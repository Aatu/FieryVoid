// Port of client/renderer/phaseStrategy/PhaseStrategy.js (published as window.PhaseStrategy). The base of every phase strategy: board events (clicks, hovers, scrolls, zooms), ship selection and targeting, tooltips and the unit picker, system info and arcs, EW and ballistic display toggles, declared areas, Energy Draining Field discs and the EDF net preview.
//
// A constructor function with assigned (enumerable) prototype methods, as in the legacy file: the still-
// legacy DeploymentPhaseStrategy calls it as `PhaseStrategy.call(this, ...)`. createPhaseStrategy() is the
// legacy IIFE. Ported by the checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13): the
// legacy source with types added, `var` -> `let`, and the client globals it names read from window at call
// time. The generated interface lists its fields and methods; tightening those types is later work.
import { mathlib } from '../../mathlib';
import { Box3 } from 'three';
import { flatOverlayMatrix, matrix3dCss } from '../flatOverlay';
import type { VortexFacingPending } from '../../UI/vortexFacing';
import type { HexCoord, Point } from '../../types/geometry';
import type { Offset } from '../../model/hexagon/Offset';
import type { Ship } from '../../model/ship';
import type { Fighter, ShipSystem, Weapon } from '../../model/shipSystem';
import type { MovementEntry } from '../../types/entries';
import type { GameData } from '../../types/gamedata';
import { getMoves, getSystemArray, valuesOf } from '../../model/accessors';
import type { ShipIconContainer } from '../icon/ShipIconContainer';
import type { BallisticIconContainer } from '../icon/BallisticIconContainer';
import type { ShipWindowManager } from '../shipWindowManager';
import type { CoordinateConverter } from '../../lib/coordinateConverter';
import type { HexPicker } from '../../UI/SelectFromShips';
import type { ReplayUI } from '../../UI/replayUI';
import type { ShipTooltip } from '../../UI/ShipTooltip';
import type { ShipTooltipMenu } from '../../UI/shipTooltipMenu';
import type { ShipTooltipBallisticsMenu } from '../../UI/ShipTooltipBallisticsMenu';
import type { Scene } from 'three';
import type { webglScene as WebglScene } from '../webglScene';
import type { ShipIcon } from '../icon/ShipIcon';
import type { createEWIconContainer } from '../icon/EWIconContainer';
import type { AnimationStrategy } from '../animationStrategy/AnimationStrategy';
import type { UIManager } from '../../UI/reactJs/UI';
import type { ShipMovementUI } from '../../UI/shipMovement';
import type { BoardPayload, EwRangeHoverPayload, HexTargetedPayload, KeyPayload, OpenShipWindowPayload, ScrollToShipPayload, ShipPayload, ShipTargetedPayload, SplitOrderRemovedPayload, StructurePayload, SystemPayload, SystemDataChangedPayload, ZoomPayload } from '../../types/events';
import type { EdfNet } from '../../model/EdfNetLinks';
import type { GateSignalPending } from '../../UI/gateSignal';
import { currentStripIcon } from '../../UI/shipTooltipWeapons';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export type EWIconContainer = InstanceType<ReturnType<typeof createEWIconContainer>>;

/** The ship whose movement UI drawMovementUI drew, and its icon (positionMovementUI follows it). */
export interface PhaseMovementUI {
    element: ShipMovementUI['uiElement'];
    ship: Ship;
    icon: ShipIcon;
    position: null; // never set
}

/** What onClickEvent hands its click callbacks: the click, and whether it lands on a visible unit. */
export interface BoardClick {
    payload: BoardPayload;
    landsOnUnit: boolean;
}

/** What showSystemInfo records about the open system info box (hideSystemInfo and the hover handlers read it). */
export interface SystemInfoState {
    menu: boolean; // opened by a click (the system's menu) rather than a hover
    element: Any; // the hovered DOM element (jQuery or plain)
    system: ShipSystem;
    structureBar: boolean;
    craft: Fighter | null;
}

export interface PhaseStrategy {
    inactive: boolean;
    gamedata: GameData; // TYPE-ODDITY: null until the strategy is activated (set before any use)
    shipIconContainer: ShipIconContainer;
    ewIconContainer: EWIconContainer; // TYPE-ODDITY: null until activated
    ballisticIconContainer: BallisticIconContainer; // TYPE-ODDITY: null until activated
    shipWindowManager: ShipWindowManager; // TYPE-ODDITY: null until activated
    coordinateConverter: CoordinateConverter;
    currentlyMouseOveredIds: string | null; // the hovered icons' shipIds concatenated
    onMouseOutCallbacks: (() => unknown)[]; // run once on mouse-out, then dropped
    onZoomCallbacks: ((payload: ZoomPayload) => unknown)[]; // kept while the callback returns truthy
    onScrollCallbacks: ((payload: Point) => unknown)[]; // kept while the callback returns truthy
    onClickCallbacks: ((click?: BoardClick) => unknown)[]; // kept while the callback returns truthy; MovementPhaseStrategy runs them with no argument
    selectedShip: Ship; // TYPE-ODDITY: null while nothing is selected; most readers assume a selection and pass it on unguarded (as gamedata.getShip returns null typed Ship)
    targetedShip: Ship | null;
    chargeMarkedIcon: ShipIcon | null;
    animationStrategy: AnimationStrategy; // TYPE-ODDITY: null until activated (Replay narrows it to its subclass)
    replayUI: ReplayUI | null;
    shipTooltip: ShipTooltip | null;
    selectFromShips: HexPicker | null;
    movementUI: PhaseMovementUI | null;
    onDoneCallback: (() => void) | null | undefined; // undefined when activate got none
    systemInfoState: SystemInfoState | null;
    _lastHoveredHex: HexCoord | null;
    _startHexRuler: Offset | null;
    uiManager: UIManager;
    hoveredArcSystem: { ship: Ship; system: ShipSystem } | null;
    ewRangeHover: { icon: ShipIcon; type: string } | null;
    onOpenShipWindowFor(payload: OpenShipWindowPayload): void;
    onCloseShipWindow(payload: ShipPayload): void;
    onCloseSystemInfo(): void;
    hideSystemInfo(force?: boolean): boolean;
    refreshSystemArcs(): void;
    showSystemInfo(ship: Ship, system: ShipSystem, element: Any, menu: boolean, structureBar?: boolean, craft?: Fighter | null): void;
    consumeGamedata(): void;
    render(coordinateConverter: CoordinateConverter, scene: Scene, zoom: number): void;
    isAnimating(): boolean;
    update(gamedata: GameData): void;
    activate(shipIcons: ShipIconContainer, ewIconContainer: EWIconContainer, ballisticIconContainer: BallisticIconContainer, gamedata: GameData, webglScene: WebglScene, shipWindowManager: ShipWindowManager, doneCallback?: (() => void) | null): PhaseStrategy;
    deactivate(ignored?: unknown): PhaseStrategy | void; // TYPE-ODDITY: Initial/Movement/Replay pass `true`, which nothing reads; the Deployment/Fire/PreFiring overrides return nothing (no caller reads it)
    onEvent(name: string, payload: Any): void; // payload: any event's (see types/events.ts), passed through to on<name>
    syncDeclaredAreas(ship: Ship): void;
    syncAllDeclaredAreas(): void;
    syncAllEdfFields(): void;
    syncEdfNetPreview(): void;
    onScrollToShip(payload: ScrollToShipPayload): void;
    onScrollEvent(payload: Point): void;
    onZoomEvent(payload: ZoomPayload): void;
    onClickEvent(payload: BoardPayload): void;
    onMouseDownEvent(payload: BoardPayload): void;
    onHexClicked(payload: BoardPayload): void;
    onShipsClicked(ships: Ship[], payload: BoardPayload): void;
    onShipRightClicked(ship: Ship, ignored?: unknown): void; // TYPE-ODDITY: onClickEvent passes the payload, which nothing reads
    onShipClicked(ship: Ship, payload: BoardPayload): void;
    selectShip(ship: Ship, payload: BoardPayload): void;
    canSelectShip(ship: Ship): boolean;
    setSelectedShip(ship: Ship): void;
    deselectShip(ship: Ship, keepWeapons?: boolean): void;
    syncChargeMarker(): void;
    syncWarLeaderMarkers(): void;
    targetShip(ship: Ship, payload: BoardPayload): void;
    onMouseMoveEvent(payload: BoardPayload): void;
    onMouseOutShips(ships: Ship | Ship[], payload?: BoardPayload): void; // TYPE-ODDITY: SelectFromShips passes one ship; the base ignores it
    onMouseOverShips(ships: Ship[], payload: BoardPayload): void;
    onMouseOverShip(ship: Ship, payload: BoardPayload): void;
    showShipEW(ship: Ship): void;
    hideShipEW(ship: Ship): void;
    showShipTooltip(ships: Ship | Ship[], payload: BoardPayload, menu: ShipTooltipMenu | null, hide: boolean, ballisticsMenu?: ShipTooltipBallisticsMenu): void;
    showSelectFromShips(ships: Ship[], payload: BoardPayload): void;
    keepsSelectFromShipsOpen(): boolean;
    onMapClickForSelectFromShips(selectFromShips: HexPicker, click?: BoardClick): boolean;
    refreshSelectFromShips(): void;
    hideShipTooltip(shipTooltip: ShipTooltip | null): void;
    hideSelectFromShips(selectFromShips: HexPicker | null): void;
    repositionSelectFromShips(): boolean;
    repositionTooltip(): boolean;
    positionMovementUI(): boolean;
    onVortexFacingRequested(payload: VortexFacingPending): void;
    hideVortexFacingUI(pending: VortexFacingPending): void;
    positionVortexFacingUI(): boolean;
    onGateSignalRequested(payload: GateSignalPending): void;
    hideGateSignalUI(pending: GateSignalPending): void;
    positionGateSignalUI(): boolean;
    redrawMovementUI(ignored?: unknown): void; // TYPE-ODDITY: onShipMovementChanged passes the ship, which nothing reads
    drawMovementUI(ship: Ship): void;
    hideMovementUI(): void;
    selectFirstOwnShipOrActiveShip(): void;
    done(): void;
    onSystemMouseOver(payload: SystemPayload): void;
    onSystemMouseOut(): void;
    onStructureMouseOver(payload: StructurePayload): void;
    onStructureMouseOut(): void;
    onEwRangeHover(payload: EwRangeHoverPayload): void;
    createReplayUI(gamedata: GameData): void;
    changeAnimationStrategy(newAnimationStartegy: AnimationStrategy): void;
    setPhaseHeader(name: string | false, shipName?: string): void;
    onShipEwChanged(payload: ShipPayload): void;
    onShipMovementChanged(payload: ShipPayload): void;
    onShowAllEW(payload: KeyPayload): void;
    onShowFriendlyEW(payload: KeyPayload): void;
    onShowEnemyEW(payload: KeyPayload): void;
    showAppropriateEW(): void;
    showAppropriateHighlight(): void;
    onSystemDataChanged(payload: SystemDataChangedPayload): void;
    onSystemClicked(payload: SystemPayload): void;
    onHexTargeted(payload: HexTargetedPayload): void;
    onShipTargeted(payload: ShipTargetedPayload): void;
    onSplitOrderRemoved(payload: SplitOrderRemovedPayload): void;
    onToggleFriendlyBallisticLines(payload: KeyPayload): void;
    onToggleEnemyBallisticLines(payload: KeyPayload): void;
    onShowAllBallistics(payload: KeyPayload): void;
    onShowFriendlyBallistics(payload: KeyPayload): void;
    onShowEnemyBallistics(payload: KeyPayload): void;
    onToggleLoS(payload: KeyPayload): void;
    onToggleHexNumbers(payload: KeyPayload): void;
    onToggleBackground(payload: KeyPayload): void;
    onCloseAllWindows(payload: KeyPayload): void;
    [member: string]: Any;
}

export interface PhaseStrategyConstructor {
    new (...args: Any[]): PhaseStrategy;
    prototype: PhaseStrategy;
    isOffBoardForEdf(icon: ShipIcon | null | undefined): boolean;
    getStowedEdfRadius(ship: Ship): number;
    getEdfRadiusForShip(ship: Ship): number;
    shipCarriesEdf(ship: Ship): boolean;
    EDF_NET_PREVIEW_PHASES: number[];
    anyEdfNetPresent(): boolean;
    buildEdfNetPreview(iconContainer: ShipIconContainer | null): HexCoord[] | null; // the Nets' own hexes to draw; [] / null when no Net is on the board
}

export function createPhaseStrategy(): PhaseStrategyConstructor {

    const PhaseStrategy = function PhaseStrategy(this: PhaseStrategy, coordinateConverter: CoordinateConverter) {
        this.inactive = true;
        this.gamedata = null as unknown as GameData; // TYPE-ODDITY: null until activated (see the field)
        this.shipIconContainer = null as unknown as ShipIconContainer; // TYPE-ODDITY: null until the strategy is activated (set before any use)
        this.ewIconContainer = null as unknown as EWIconContainer; // TYPE-ODDITY: null until activated
        this.ballisticIconContainer = null as unknown as BallisticIconContainer; // TYPE-ODDITY: null until activated
        this.shipWindowManager = null as unknown as ShipWindowManager; // TYPE-ODDITY: null until activated
        this.coordinateConverter = coordinateConverter;
        this.currentlyMouseOveredIds = null;

        this.onMouseOutCallbacks = [];
        this.onZoomCallbacks = [this.repositionTooltip.bind(this), this.positionMovementUI.bind(this), this.repositionSelectFromShips.bind(this), this.positionVortexFacingUI.bind(this), this.positionGateSignalUI.bind(this)];
        this.onScrollCallbacks = [this.repositionTooltip.bind(this), this.positionMovementUI.bind(this), this.repositionSelectFromShips.bind(this), this.positionVortexFacingUI.bind(this), this.positionGateSignalUI.bind(this)];
        this.onClickCallbacks = [this.hideSystemInfo.bind(this, true)];

        this.selectedShip = null as unknown as Ship; // TYPE-ODDITY: null while nothing is selected (see the field)
        this.targetedShip = null;
        this.chargeMarkedIcon = null; //the icon wearing the charge crosshair (syncChargeMarker)
        this.animationStrategy = null as unknown as AnimationStrategy; // TYPE-ODDITY: null until activated
        this.replayUI = null;

        this.shipTooltip = null;
        this.selectFromShips = null;
        this.movementUI = null;

        this.onDoneCallback = null;

        this.systemInfoState = null;
        this._lastHoveredHex = null;
        this._startHexRuler = null;

        this.uiManager = new window.UIManager(window.$("body")[0]);
    } as unknown as PhaseStrategyConstructor;

    /* `payload.select` additionally makes the ship the selected ship, for callers where
       clicking its name means "this is the one I want to act on" - the fleet list's rows
       (user, 2026-09-17). OFF BY DEFAULT and it matters: the map's own tooltip menu opens a
       window for a ship that is already selected or targeted (shipTooltipMenu.js), and must
       not steal the selection out from under itself.

       THE SAME THREE GUARDS AS onScrollToShip, in the same order and for the same reasons:
       setSelectedShip calls getByShip(...).setSelected, which throws for a unit with no icon
       (a docked flight, a hyperspace reinforcement); shouldBeHidden keeps an undetected enemy
       and an undeployed hull out; and canSelectShip carries each phase's own rule, so a row
       click can neither declare a fire order nor jump the movement sequence.

       ⚠️ The guards are around the SELECTION, never around the window. Opening a window
       reveals no board position, which is the only thing those guards exist to protect - and
       for a docked unit the window is the only route to its contents at all. */
    PhaseStrategy.prototype.onOpenShipWindowFor = function (this: PhaseStrategy, payload: OpenShipWindowPayload) {
        //The ship card's "Ship details" button is a toggle: pressed while that ship's window is
        //open, it closes it (payload.toggle - shipTooltipMenu.js openSCS).
        if (payload.toggle && payload.ship && this.shipWindowManager.isOpen(payload.ship)) {
            this.onCloseShipWindow(payload);
            return;
        }

        this.shipWindowManager.open(payload.ship);

        if (!payload.select || !payload.ship) return;
        if (!this.shipIconContainer.getById(payload.ship.id)) return;
        if (window.shipManager.shouldBeHidden(payload.ship)) return;

        if (this.canSelectShip(payload.ship)) {
            this.setSelectedShip(payload.ship);
        }
    }

    PhaseStrategy.prototype.onCloseShipWindow = function (this: PhaseStrategy, payload: ShipPayload) {
        this.shipWindowManager.close(payload.ship);
        //a window closed under the cursor never fires mouse-out on its health bar - sweep any
        //structure wedge it left behind
        this.onStructureMouseOut();
    }

    PhaseStrategy.prototype.onCloseSystemInfo = function (this: PhaseStrategy) {
        this.hideSystemInfo(true);
    }

    PhaseStrategy.prototype.hideSystemInfo = function (this: PhaseStrategy, force: boolean | undefined) {
        if (!this.systemInfoState) {
            return true;
        }

        if (!this.systemInfoState.menu || force) {
            this.uiManager.hideSystemInfo();
            this.systemInfoState = null;
        }

        this.hoveredArcSystem = null;
        this.refreshSystemArcs();

        return true;
    }

    /* ⭐ JUMP_POINTS_PLAN.md Stage 6 - WHOSE ARC IS ON SCREEN, decided in one place.
     *
     * Arcs used to be a pure hover display: three call sites each cleared every icon's arcs, and
     * onSystemMouseOver drew the one under the pointer. That lost the arc at the exact moment a
     * HEX-TARGETED system needs it - the player clicks the icon to SELECT the system, the pointer
     * leaves, mouse-out fires, and the overlay showing where they may aim disappears just as they
     * turn to the map to aim (user request 2026-08-22).
     *
     * So the answer is now "the hovered system, plus anything selected that asks to stay up", and
     * every site that used to clear arcs calls this instead. The hovered system is remembered
     * (this.hoveredArcSystem) rather than passed, because the sweep also has to run from
     * onSystemDataChanged - selecting and unselecting both land there - and that must not tear
     * down an arc the pointer is still sitting on.
     *
     * Deliberately narrow: shipManager.systems.showsArcWhenSelected holds the short list and says
     * why. Every gun's arc left standing would paint the map solid on a selected broadside. */
    PhaseStrategy.prototype.refreshSystemArcs = function (this: PhaseStrategy) {
        if (!this.shipIconContainer) return;

        this.shipIconContainer.getArray().forEach(function (icon) {
            icon.hideWeaponArcs();
        });

        let drawn: ShipSystem[] = [];
        let container = this.shipIconContainer;

        let draw = function (ship: Ship, system: ShipSystem) {
            if (!ship || !system) return;
            if (drawn.indexOf(system) !== -1) return;  //never twice - two fills would alpha-compound
            let icon = container.getByShip(ship);
            if (!icon) return;
            icon.showWeaponArc(ship, system);
            drawn.push(system);
        };

        if (this.hoveredArcSystem) draw(this.hoveredArcSystem.ship, this.hoveredArcSystem.system);

        if (!window.gamedata.selectedSystems) return;
        window.gamedata.selectedSystems.forEach(function (system: ShipSystem) {
            if (!window.shipManager.systems.showsArcWhenSelected(system)) return;
            draw(system.ship, system);
        });
    };

    /* The ship window an element sits in (ShipWindow tags its container data-ship-window), or null: the system card opens
       BESIDE it rather than over its icons - the rule the lobby's shipWindowBox gives its click menu. */
    function shipWindowBox(element: Any) {
        let el = element && (element.getBoundingClientRect ? element : (element.get ? element.get(0) : null));
        let win = el && el.closest ? el.closest('[data-ship-window]') : null;
        return win ? win.getBoundingClientRect() : null;
    }

    //structureBar: a section's health bar raised it (onStructureMouseOver) - the card for that block's Structure, which the bar's
    //  own mouse-out takes down again. Until 2026-11-08 this flag was `officersOnly`, the bar's officers-only tooltip.
    //craft: the flight craft card hovered (FighterIcon), so a flight's tooltip lists only the officers one-to-a-craft aboard it
    PhaseStrategy.prototype.showSystemInfo = function (this: PhaseStrategy, ship: Ship, system: ShipSystem, element: Any, menu: boolean, structureBar: boolean | undefined, craft: Fighter) {
        if (this.systemInfoState && this.systemInfoState.menu && !menu) {
            return;
        }

        let boundingBox = element.getBoundingClientRect ? element.getBoundingClientRect() : element.get(0).getBoundingClientRect();

        if (menu) {
            if (!this.uiManager.canShowSystemInfoMenu(ship, system)) {
                this.hideSystemInfo(true);
                return;
            }
            this.uiManager.showSystemInfoMenu({ ship: ship, selectedShip: this.selectedShip, system: system, boundingBox: boundingBox });
        } else {
            this.uiManager.showSystemInfo({ ship: ship, selectedShip: this.selectedShip, system: system, boundingBox: boundingBox, avoidBox: shipWindowBox(element), structureBar: Boolean(structureBar), craft: craft || null });
        }
        this.systemInfoState = { menu: menu, element: element, system: system, structureBar: Boolean(structureBar) && !menu, craft: craft || null }
    }

    PhaseStrategy.prototype.consumeGamedata = function (this: PhaseStrategy) {
        this.shipIconContainer.consumeGamedata(this.gamedata);
        this.animationStrategy.update(this.gamedata);
        // @ts-expect-error -- legacy passes an extra argument (the icon container), which consumeGamedata ignores
        this.ewIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
        this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
        this.redrawMovementUI();
    };

    PhaseStrategy.prototype.render = function (this: PhaseStrategy, coordinateConverter: CoordinateConverter, scene: Scene, zoom: number) {
        this.animationStrategy.render(coordinateConverter, scene, zoom);
    };

    // Idle render-loop gating: delegates to the animation strategy so
    // webglScene can keep rendering full frames only while animations play.
    PhaseStrategy.prototype.isAnimating = function (this: PhaseStrategy) {
        return Boolean(this.animationStrategy && this.animationStrategy.isAnimating());
    };

    PhaseStrategy.prototype.update = function (this: PhaseStrategy, gamedata: GameData) {
        this.gamedata = gamedata;
        this.consumeGamedata();
        //this.refreshModifiedShips(); //Fix was actually server side, so comment this out for now in case sueful later - DK.
        this.ewIconContainer.hide();
        this.ballisticIconContainer.show();
        this.syncAllDeclaredAreas(); //a poll rebuilds every ship, so re-read what each weapon has declared
        this.syncAllEdfFields();     //standing overlay, same reason
        this.syncEdfNetPreview();    //and the Net field, which a poll may have moved under us
        this.syncChargeMarker();     //and the charge crosshair, whose `charged` the poll may have brought
    };

    /*// A same-phase poll (this.update, as opposed to a phase-change activate()) refreshes ship
    // icons/EW/ballistics/movement via consumeGamedata, but NOT a ship's movement glyphs unless it
    // is selected, nor the predicted hit-chance in the weapon list / system-info tooltip. When the
    // server sends a ship flagged isModified - a buff applied at LOAD to ANOTHER ship (Gravitic
    // Augmenter Mode 2 gives a Warrior +OB/+thrust and 3 forced jink; stripForJson emits the buffed
    // stats + the transient forced jink), those changes silently fail to show until the phase flips
    // or the user clicks the ship / refreshes. Poke the existing re-render hooks for each modified
    // ship so its jink/thrust display and everyone's hit-chance against it update in place. Cheap:
    // isModified is set on a handful of buffed flights only, so the loop is a no-op almost always.
    PhaseStrategy.prototype.refreshModifiedShips = function () {
        for (const ship of this.gamedata.ships || []) {
            if (!ship || !ship.isModified) continue;

            this.onShipMovementChanged({ ship: ship });   // jink/thrust glyphs + ballistic lines
            PhaseStrategy.prototype.onSystemDataChanged.call(this, { ship: ship }); // predicted hit chance
        }
    };*/

    PhaseStrategy.prototype.activate = function (this: PhaseStrategy, shipIcons: ShipIconContainer, ewIconContainer: EWIconContainer, ballisticIconContainer: BallisticIconContainer, gamedata: GameData, webglScene: WebglScene, shipWindowManager: ShipWindowManager, doneCallback: (() => void) | null | undefined) {
        this.shipIconContainer = shipIcons;
        this.ewIconContainer = ewIconContainer;
        this.ballisticIconContainer = ballisticIconContainer;
        this.gamedata = gamedata;
        this.inactive = false;
        this.consumeGamedata();
        this.shipIconContainer.setAllSelected(false);
        this.ballisticIconContainer.show();
        this.onDoneCallback = doneCallback;
        this.shipWindowManager = shipWindowManager;
        this.createReplayUI(gamedata);
        this.showAppropriateHighlight();
        this.showAppropriateEW();
        this.syncAllDeclaredAreas();
        this.syncAllEdfFields();
        this.syncEdfNetPreview();
        this.syncChargeMarker();
        return this;
    };

    PhaseStrategy.prototype.deactivate = function (this: PhaseStrategy) {
        this.inactive = true;
        this.animationStrategy.deactivate();
        this.replayUI && this.replayUI.deactivate();

        if (this.ballisticIconContainer) {
            this.ballisticIconContainer.hide();
        }

        if (this.ewIconContainer) {
            this.ewIconContainer.hide();
        }

        if (this.shipTooltip) {
            this.shipTooltip.destroy();
        }

        if (this.selectedShip) {
            this.deselectShip(this.selectedShip);
        }

        if (this.selectFromShips) { //To clear selectFromShips correctly if player clicks Commit before clicking anywhere else - DK 10/24
            this.hideSelectFromShips(this.selectFromShips);
        }

        //Same reason: a vortex declaration left mid-transaction when the phase ends is a discard,
        //and its preview sprites must not outlive the phase that owns them.
        window.UI.vortexFacing.close();

        //And the same again for a fixed jump gate's duration panel (JUMP_GATES_PLAN.md Stage 3).
        //Nothing is declared until SIGNAL is pressed, so an open panel at phase end is simply
        //abandoned - but the div is outside the WebGL canvas and would otherwise stay on screen.
        window.UI.gateSignal.close();

        this.currentlyMouseOveredIds = null;

        this.uiManager.hideWeaponList();
        this.hideSystemInfo(true);

        /* ⭐ AND EVERY WEAPON ARC COMES DOWN, WHATEVER hideSystemInfo DID (HYPERSPACE_IMPROVEMENTS_PLAN.md
           H5 follow-up, play test 4367). hideSystemInfo only sweeps arcs while an info panel is open, and
           the deselect above cannot do it either: its unSelectWeapon raises SystemDataChanged, which
           PhaseDirector.relayEvent drops because this strategy is already inactive. So a SELECTED
           arc-when-selected system - a Jump Engine clicked in Initial Orders - left its yellow reach disc
           on the map into the phases after, until something next hovered a system. The new phase draws
           whatever arcs it wants itself. */
        this.hoveredArcSystem = null;
        if (this.shipIconContainer) {
            this.shipIconContainer.getArray().forEach(function (icon) { icon.hideWeaponArcs(); });
        }

        this.shipWindowManager.closeAll();

        // ts-client-fixes: legacy passed this callback to getArray, which takes none, so it never ran
        this.shipIconContainer.getArray().forEach((icon) => {
            icon.showSideSprite(false);
            icon.setHighlighted(false);
        })

        return this;
    };

    PhaseStrategy.prototype.onEvent = function (this: PhaseStrategy, name: string, payload: Any) {
        let target = this['on' + name];
        if (target && typeof target == 'function') {
            target.call(this, payload);
        }
    };

    /* Declared-area overlays (Weapon.getDeclaredArea / ShipIcon.showDeclaredArea) put in step with
       what this ship's weapons have actually declared. State-driven rather than event-driven on
       purpose: a weapon says what it wants shown and this decides when, so a weapon never has to
       raise or tear down anything, and every route into and out of an order is covered by the one
       mechanism - the activation menu, doDeactivate, the generic remove-fire-order button, a
       server-side change arriving on a poll, and a page reload mid-phase (which rebuilds the weapon
       with its order already in place, so its doActivate never runs again).

       showDeclaredArea itself no-ops when what is already drawn is still correct, so calling this as
       often as we do costs a walk of the ship's systems and nothing else.

       OWN SIDE ONLY. A declared area says what a ship is ABOUT to do, which is precisely the thing
       the per-viewer masking exists to keep from the other side (see the Planet-Cracker Beam's
       hideFireOrdersFromEnemies - an enemy client is not sent the order at all, so its
       getDeclaredArea would return null anyway). The gate is here rather than left to each weapon so
       that a future opt-in whose orders AREN'T masked cannot quietly become an info leak.

       On the base strategy so it holds in every phase. */
    PhaseStrategy.prototype.syncDeclaredAreas = function (this: PhaseStrategy, ship: Ship) {
        if (!ship || !ship.systems) return;
        if (!window.gamedata.isMyorMyTeamShip(ship)) return;

        let icon = this.shipIconContainer.getByShip(ship);
        if (!icon) return;

        getSystemArray(ship).forEach(function (system: ShipSystem) { // any system; only some have getDeclaredArea
            if (typeof system.getDeclaredArea !== 'function') return;

            let spec = system.getDeclaredArea();

            if (spec) icon.showDeclaredArea(system, spec);
            else icon.removeDeclaredArea(system);
        });
    };

    PhaseStrategy.prototype.syncAllDeclaredAreas = function (this: PhaseStrategy) {
        this.shipIconContainer.getArray().forEach(function (this: PhaseStrategy, icon) {
            this.syncDeclaredAreas(icon.ship);
        }, this);
    };

    /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 2.1, Stage 4). Redraw every Energy Draining
       Field disc. Same shape and the same two call sites as syncAllDeclaredAreas above: a poll
       rebuilds every ship object, so a standing overlay has to be re-read rather than assumed.

       ⚠️ requestRender() (plan trap 10 / arch_render_loop_idle_gating): the render loop is idle-
       gated, so a scene mutation made outside the animation list is simply never drawn without it.
       Only asked for when something actually changed - a redraw of nothing must not wake the loop
       on every poll of every game.

       ⚠️ gamedata.edfHexes is the cheap gate: the server publishes it as null when no field is on
       the board, so an ordinary game does one property read and skips the whole sweep. */
    PhaseStrategy.prototype.syncAllEdfFields = function (this: PhaseStrategy) {
        let anyField = !!(window.gamedata && window.gamedata.edfHexes);
        let changed = false;

        this.shipIconContainer.getArray().forEach(function (icon) {
            /* ⭐ Stage 19 (3.14d): the disc also covers any field projected by a unit STOWED in this
               hull, because a docked ship has no icon of its own to hang one on and its field is
               still operational (user ruling 2026-09-12). The larger of the two wins - they are
               concentric, sharing the carrier's hex - so a Traveler carrying a Guideship draws the
               Guideship's wider circle and nothing is drawn twice. */
            let radius = (anyField && !PhaseStrategy.isOffBoardForEdf(icon))
                ? Math.max(PhaseStrategy.getEdfRadiusForShip(icon.ship), PhaseStrategy.getStowedEdfRadius(icon.ship))
                : 0;

            /* ⚠️ `changed` is what the icon REPORTS, not "we called it". showEdfField rebuilds
               nothing when the disc it would draw is the one already on screen, and a standing
               field must not wake the idle-gated render loop on every poll of every turn. */
            if (radius > 0) {
                if (icon.showEdfField(radius)) changed = true;
            } else if (icon.removeEdfField()) {
                changed = true;
            }
        }, this);

        if (changed && window.webglScene && window.webglScene.requestRender) window.webglScene.requestRender();
    };

    /* IS THIS UNIT OFF THE BOARD, as far as its fields go (user report 2026-09-11)? Not placed yet -
       its only row is the off-map 'start' marker its slot gave it (turn 1, a late slot, a
       reinforcement on its arrival turn) - or queued into a hangar or Docking Bay during Deployment.
       Either way it projects nothing, so neither its disc nor its Net is drawn; before this a Walker
       waiting to deploy drew both at that marker, off the edge of the map. Mirrors the test in
       TacGamedata::setEdfHexes. 'start' rows are only ever a unit's FIRST row (submitMovement never
       writes one), so the last row being 'start' means it has no other; Generated Terrain (userid
       -5) is placed BY its 'start' row, the exemption getLastTurnMovement makes. */
    PhaseStrategy.isOffBoardForEdf = function (icon: Any) { // Any: getLastMovement's union (a default position has no type) is read unguarded
        let ship = icon && icon.ship;
        if (!ship) return true;
        if (ship.pendingDeployDock || ship.pendingLcvDeployDock) return true;
        //Placed but not ARRIVED: a late-slot unit stands at its entry hex the turn before it comes in
        //(user request 2026-09-11). Its icon is hidden in later phases, but the Net preview walks
        //hidden icons too, so without this it linked a Net that is not on the board yet.
        if (window.shipManager && window.gamedata && window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return true;
        if (ship.userid == -5) return false;
        let move = icon.getLastMovement();
        return !!(move && move.type === 'start');
    };

    /* The largest active field this unit projects, or 0. effectiveRadius is published by
       EnergyDrainingField::stripForJson AFTER criticals and boost - see the note on
       ShipIcon.showEdfField for why it is not recomputed here.
       A destroyed or offlined field publishes 0 from getEdfRadius(), so no separate test is
       needed; a hidden ship has no icon in the container in the first place.

       ⭐ THE UNCOMMITTED BOOST (user request 2026-09-05). Double power is allocated in Initial
       Orders and the server does not learn about it until the phase is SUBMITTED - so a player
       deciding whether the extra hexes are worth the power saw the disc grow only after it was
       too late to change their mind. The uncommitted allocation lives in system.power, which is
       what shipManager.power.getBoost reads, so the local answer is available the instant the
       + or - is clicked.

       ⚠️ IT PICKS BETWEEN TWO PUBLISHED NUMBERS - it does NOT add boostRadiusBonus itself. That
       matters: a variable field that has taken an EdfBoostLost critical can still have power
       allocated to it (the client cannot see criticals here and hasMaxBoost does not test them),
       and adding the bonus locally would draw a disc the server will never honour. The server
       publishes boostedRadius from getEdfBoostedRadius(), which already answers "the boost is
       gone" by returning the unboosted radius - so the two numbers come out EQUAL and clicking
       + correctly changes nothing on the map. Same reasoning as the note on showEdfField: the
       radius is published, never mirrored.

       ⭐ THE UNCOMMITTED OFFLINE is the same request from the other end (user 2026-09-05): a
       deactivated field projects nothing, so its disc has to go the moment it is switched off
       rather than at commit - and come back if the player changes their mind in the same phase.
       Deliberately tested FIRST and allowed to win outright: offlining does not clear a boost
       allocation, so both entries can sit on one system, and the server resolves that the same
       way (EnergyDrainingField::getEdfRadius returns 0 on !isEdfActive before it looks at
       anything else). shipManager.power.isOffline also answers true for the ForcedOffline*
       criticals, which the server has ALREADY folded into effectiveRadius - agreeing with it
       costs nothing and disagreeing would be the bug.

       No viewer test is needed for either. system.power is whatever the server chose to send
       THIS viewer, so an enemy's hidden allocation reads 0; and once orders are committed the
       published numbers say the same thing, which is why this is also correct in every later
       phase. */
    /* The largest Energy Draining Field radius projected by the units STOWED in this hull, or 0
       (WALKERS_OF_SIGMA_PLAN.md 3.14d, Stage 19).

       ⭐⭐ TWO SOURCES, AND THE SECOND IS WHY THE FIRST IS NOT ENOUGH. Walking the bay's own ship
       list gives the OWNER a live answer that follows the power they are allocating this phase -
       but that list is masked for an opponent, who would then see the drain applied over hexes with
       no disc drawn on them (the hexes themselves are public in gamedata.edfHexes; only the SOURCE
       is hidden). So the server also publishes the finished number per hangar, to everyone, and the
       two are maxed: the owner gets the live figure, the opponent gets the committed one, and
       neither can see a field that is not really there. Same shape as Stage 18's D47 and for the
       same reason - a derived figure with a MASKED input needs a published twin, not a wider mask. */
    PhaseStrategy.getStowedEdfRadius = function (ship: Ship) {
        if (!ship || !ship.systems) return 0;
        let best = 0;
        for (const bay of valuesOf(ship.systems)) {
            if (!bay) continue;
            let published = parseInt(bay.stowedEdfRadius, 10);
            if (!isNaN(published) && published > best) best = published;

            //The live half: only ever populated for the viewer's own side.
            let ids: Array<number | string> = [];
            if (bay.isDockingBay && Array.isArray(bay.shipsDocked)) {
                bay.shipsDocked.forEach(function (e) { if (e) ids.push(e.shipId); });
            }
            if (bay.lcvDocked && bay.lcvDocked.shipId !== undefined) ids.push(bay.lcvDocked.shipId);
            if (Array.isArray(bay.hangarUsage)) {
                bay.hangarUsage.forEach(function (e) { if (e && e.dockedFlightId) ids.push(e.dockedFlightId); });
            }
            for (let k = 0; k < ids.length; k++) {
                let stowed = window.gamedata ? window.gamedata.getShip(ids[k]) : null;
                if (!stowed || window.shipManager.isDestroyedByDamage(stowed)) continue;
                let r = PhaseStrategy.getEdfRadiusForShip(stowed);
                if (r > best) best = r;
            }
        }
        return best;
    };

    PhaseStrategy.getEdfRadiusForShip = function (ship: Ship) {
        if (!ship || !ship.systems) return 0;

        let power = (window.shipManager && window.shipManager.power) ? window.shipManager.power : null;
        let best = 0;
        for (const system of valuesOf(ship.systems)) {
            if (!system || system.name !== 'EnergyDrainingField') continue;

            if (power && power.isOffline(ship, system)) continue;   //deactivated: projects nothing

            let radius = parseInt(system.effectiveRadius, 10);
            if (isNaN(radius)) continue;

            if (power && power.getBoost(system) > 0) {
                let boosted = parseInt(system.boostedRadius, 10);
                if (!isNaN(boosted) && boosted > radius) radius = boosted;
            }

            if (radius > best) best = radius;
        }
        return best;
    };

    /* Does this unit mount an Energy Draining Field at all? Only used as the gate in
       onSystemDataChanged for the events that carry no system - see the note there. */
    PhaseStrategy.shipCarriesEdf = function (ship: Ship) {
        if (!ship || !ship.systems) return false;
        for (const system of valuesOf(ship.systems)) {
            if (system && system.name === 'EnergyDrainingField') return true;
        }
        return false;
    };

    /* ---- Energy Draining NET live preview (WALKERS_OF_SIGMA_PLAN.md 3.7) ----------------------
       ⭐ WHY THIS IS NOT syncAllEdfFields. An Energy Draining FIELD is a disc around one unit, so
       its overlay hangs off that unit's icon and follows a plotted move for free. A NET's field is
       generated BETWEEN Nets - a corridor to each linked partner, and the area a ring of them
       encloses - so it is a function of where the WHOLE FORMATION is standing, and no single icon
       owns it. It therefore has to be recomputed whenever any of them moves, which is what this
       does (user request, 2026-09-05: "so the player can see where the Nets will cover as they
       consider where to move the ships").

       ⭐⭐ ADVISORY ONLY. gamedata.edfNetPreview overrides the server's edfNetHexes for DRAWING and
       for nothing else: the to-hit penalty, the drain and own-fleet immunity all read
       gamedata.edfHexes, which only ever comes from the server. See model/EdfNetLinks.js.

       ⚠️ ONLY WHERE POSITIONS ARE STILL MOVING - deployment (-1) and movement (2). Everywhere else
       the server's answer is both authoritative AND current, so letting a mirror override it there
       would turn any divergence into a permanent wrong picture instead of a self-correcting one. */
    PhaseStrategy.EDF_NET_PREVIEW_PHASES = [-1, 2];

    /* The cheap gate for the busy call sites. A game with no Net on the board must not pay for a
       walk of every icon on every plotted hex, and this answers in one pass over the ships that
       stops at the first hit. Cached per poll: gamedata.edfNetHexes is the server's own "is there
       a Net" signal, but it is NULL while the only Net is one the viewer has not yet committed a
       move for, so the system sweep is what actually settles it. */
    PhaseStrategy.anyEdfNetPresent = function () {
        if (!window.gamedata || !window.gamedata.ships) return false;
        if (window.gamedata.edfNetHexes || window.gamedata.edfNetPreview) return true;

        for (const ship of window.gamedata.ships || []) {
            if (!ship || !ship.systems) continue;
            for (const system of valuesOf(ship.systems)) {
                if (system && system.name === 'EnergyDrainingNet') return true;
            }
        }
        return false;
    };

    PhaseStrategy.prototype.syncEdfNetPreview = function (this: PhaseStrategy) {
        if (!window.gamedata) return;

        window.gamedata.edfNetPreview = (PhaseStrategy.EDF_NET_PREVIEW_PHASES.indexOf(window.gamedata.gamephase) === -1)
            ? null
            : PhaseStrategy.buildEdfNetPreview(this.shipIconContainer);

        if (!this.ballisticIconContainer || !this.ballisticIconContainer.refreshEdfNetHexes) return;

        /* ⚠️ requestRender ONLY on a real change (trap 10). This is called on every step of a
           plotted move, and a formation whose field has not changed shape must not wake the
           idle-gated render loop. refreshEdfNetHexes reports whether it actually redrew. */
        if (this.ballisticIconContainer.refreshEdfNetHexes(window.gamedata)
            && window.webglScene && window.webglScene.requestRender) {
            window.webglScene.requestRender();
        }
    };

    /* The whole Net field as it would stand if every ship stopped where it is PLOTTED right now.
       Mirrors TacGamedata::setEdfHexes()' pre-pass and then hands off to the ported resolver:
       build the coverage the discs and the Nets' own hexes already provide, note where every unit
       is standing for the corridor tie-break, then link.

       Returns null when no Net is on the board, which is the signal to fall back to the server.

       ⚠️ ICON positions, not shipManager.getShipPosition - that one reads the last COMMITTED move
       and would preview the field the player is trying to move away from. The icon's own movement
       list is what the map is drawing, so the field always agrees with the ships under it.
       ⚠️ Only ships with ICONS are considered, which is the right set by construction: a unit with
       no icon is undeployed, docked, destroyed or hidden from this viewer, and none of those
       project a field the viewer may see. */
    PhaseStrategy.buildEdfNetPreview = function (iconContainer: ShipIconContainer | null) {
        if (!window.EdfNetLinks || !iconContainer) return null;

        let nets: EdfNet[] = [];
        let coverage: Record<string, Record<number, number>> = {};
        let occupancy: Record<string, Record<number, number>> = {};
        let ownHexes: HexCoord[] = [];

        let mark = function (map: Record<string, Record<number, number>>, hex: HexCoord, team: number, value: number) {
            let key = hex.q + ',' + hex.r;
            if (!map[key]) map[key] = {};
            map[key][team] = (map[key][team] || 0) + value;
        };

        let sawOffBoardNet = false;

        iconContainer.getArray().forEach(function (icon: ShipIcon) {
            let ship = icon.ship;
            if (!ship || ship.team === undefined || ship.team === null) return;
            if (window.shipManager && window.shipManager.isDestroyed(ship)) return;

            let move = icon.getLastMovement();
            if (!move || !move.position) return;

            /* NOT ON THE BOARD (user request 2026-09-11): a unit queued into a hangar or Docking Bay
               during Deployment (either deploy-dock marker), or not placed at all yet - still on its
               slot's off-map `start` row - projects no field. So a Net aboard a Traveler, or one still
               waiting to be put down, draws nothing until the ship is on the map. It still counts as
               "there is a Net", so the preview answers EMPTY below rather than falling back to the
               server's map, which can still hold it at the position it had before it docked. */
            if (PhaseStrategy.isOffBoardForEdf(icon)) {
                for (const system of valuesOf(ship.systems)) {
                    if (system && system.name === 'EnergyDrainingNet') { sawOffBoardNet = true; break; }
                }
                return;
            }

            let pos = { q: move.position.q, r: move.position.r };
            let team = parseInt(ship.team, 10);

            occupancy[pos.q + ',' + pos.r] = occupancy[pos.q + ',' + pos.r] || {};
            (occupancy[pos.q + ',' + pos.r] as Record<number, number>)[team] = ((occupancy[pos.q + ',' + pos.r] as Record<number, number>)[team] || 0) + 1; // set just above

            //The disc half of the field, so the corridor tie-break and the fill cap both see the
            //hexes this fleet already covers. getEdfRadiusForShip answers 0 for a ship with no
            //field, and already folds in criticals, the uncommitted boost and an offlined field.
            let radius = PhaseStrategy.getEdfRadiusForShip(ship);
            let carriesSource = false;

            if (PhaseStrategy.shipCarriesEdf(ship)) {
                carriesSource = true;
                mark(coverage, pos, team, 1);
                if (radius > 0) {
                    mathlib.getNeighbouringHexes(pos, radius).forEach(function (hex) {
                        mark(coverage, hex, team, 1);
                    });
                }
            }

            let power = (window.shipManager && window.shipManager.power) ? window.shipManager.power : null;

            for (const system of valuesOf(ship.systems)) {
                if (!system || system.name !== 'EnergyDrainingNet') continue;
                if (window.shipManager.systems.isDestroyed(ship, system)) continue;
                if (power && power.isOffline(ship, system)) continue;   //deactivated: projects nothing

                //A Net is an EdfSource of radius 0 - its own hex is field before anything links.
                mark(coverage, pos, team, 1);
                nets.push({ shipId: parseInt(ship.id, 10), systemId: parseInt(system.id, 10),
                            team: team, pos: pos });

                //Mirrors the server's rule for the overlay list: a Net's own hex is only published
                //when nothing else is drawing it, so it does not lay a second blanket over the
                //middle of this ship's own disc.
                if (!carriesSource) ownHexes.push(pos);
            }
        });

        //No Net anywhere: the server's answer stands. Nets that exist but are all off the board
        //(docked, unplaced): nothing is drawn - an empty preview, not the server's stale one.
        if (!nets.length) return sawOffBoardNet ? [] : null;

        let hexes = ownHexes.map(function (hex) { return { q: hex.q, r: hex.r }; });

        window.EdfNetLinks.resolve(nets, coverage, occupancy).forEach(function (hex: HexCoord) {
            hexes.push({ q: hex.q, r: hex.r });
        });

        return hexes;
    };

    PhaseStrategy.prototype.onScrollToShip = function (this: PhaseStrategy, payload: ScrollToShipPayload) {
        let icon = this.shipIconContainer.getById(payload.shipId)
        //A ship with no icon has no position to scroll to (docked flight, undeployed,
        //stale id). Callers guard for this, but a stray id must be a no-op, not a throw.
        if (!icon) {
            return;
        }
        if (window.shipManager.shouldBeHidden(icon.ship)) {
            return;
        }

        window.webglScene.moveCameraTo(icon.getPosition())

        //Opt-in via payload.select, for callers where clicking a ship's name means "take me
        //to it so I can do something about it" - the commit-dialog ship links. setSelectedShip
        //is the primitive every selection path funnels through (selectShip, onShipRightClicked,
        //selectShipInDeploymentPhase), so the previous ship is deselected, the weapon list and
        //EW display follow, and each phase strategy stays consistent.
        //
        //canSelectShip carries each phase's own rule (own ships; in movement, only ships
        //active in the current step), so a link click can neither declare a fire order nor
        //jump the movement sequence. Ships that shouldBeHidden already returned above, and a
        //ship with no icon never gets here - setSelectedShip would throw on
        //getByShip(...).setSelected for both.
        if (payload.select && this.canSelectShip(icon.ship)) {
            this.setSelectedShip(icon.ship);
        }
    }

    PhaseStrategy.prototype.onScrollEvent = function (this: PhaseStrategy, payload: Point) {
        this.onScrollCallbacks = this.onScrollCallbacks.filter(function (callback) {
            return callback(payload);
        });
    };

    PhaseStrategy.prototype.onZoomEvent = function (this: PhaseStrategy, payload: ZoomPayload) {
        //The ship card shrinks a little as the map zooms out (ShipTooltip applyScale). FIRST, so
        //repositionTooltip and the hex picker below measure the card at its new size.
        if (window.ShipTooltip && window.ShipTooltip.applyScale && payload) {
            window.ShipTooltip.applyScale(payload.zoom);
        }
        this.onZoomCallbacks = this.onZoomCallbacks.filter(function (callback) {
            return callback(payload);
        });
    };

    PhaseStrategy.prototype.onClickEvent = function (this: PhaseStrategy, payload: BoardPayload) {
        let icons = getInterestingStuffInPosition.call(this, payload, this.gamedata.turn);

        /* What the click landed on, handed to every callback (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1).
           Only the hex picker reads it: it stays open when a click lands on a unit. Every other
           callback is a bind() with ONE bound argument and one formal parameter, so the extra
           argument is ignored - keep it that way, or give a new callback a second parameter on
           purpose.

           ⚠️ VISIBLE units only, the filter onShipsClicked and onShipClicked apply. A hex holding
           nothing but an undetected stealth unit (or an undeployed one) is empty space to the
           player, and a picker that stayed open on a click there would reveal that it is not. */
        let gd = this.gamedata;
        let click: BoardClick = {
            payload: payload,
            landsOnUnit: icons.some(function (icon: ShipIcon) {
                let ship = gd.getShip(icon.shipId);
                return !!ship && !window.shipManager.shouldBeHidden(ship);
            })
        };

        this.onClickCallbacks = this.onClickCallbacks.filter(function (callback) {
            return callback(click);
        });

        if (icons.length > 1) {
            this.onShipsClicked(icons.map(function (this: PhaseStrategy, icon: ShipIcon) {
                return this.gamedata.getShip(icon.shipId);
            }, this), payload);
        } else if (icons.length === 1) {
            if (payload.button !== 0 && payload.button !== undefined) {
                this.onShipRightClicked(this.gamedata.getShip((icons[0] as ShipIcon).shipId), payload);
            } else {
                this.onShipClicked(this.gamedata.getShip((icons[0] as ShipIcon).shipId), payload);
            }
        } else {
            this.onHexClicked(payload);
        }
    };

    PhaseStrategy.prototype.onMouseDownEvent = function (this: PhaseStrategy, payload: BoardPayload) {
        if (window.gamedata.showLoS) {
            this._startHexRuler = payload.hex;
            mathlib.clearLosSprite();
        }
    };

    PhaseStrategy.prototype.onHexClicked = function (this: PhaseStrategy, payload: BoardPayload) {
        if (window.gamedata.showLoS) {
            if (payload.button == 2) { //Right click, just clear and reset to this.selectedShip
                this._startHexRuler = null; //reset.
                mathlib.clearLosSprite();
            } else {
                this._startHexRuler = null; //reset start point on any other type of click
                mathlib.clearLosSprite();
                this._startHexRuler = payload.hex;
            }
        }
    };

    PhaseStrategy.prototype.onShipsClicked = function (this: PhaseStrategy, ships: Ship[], payload: BoardPayload) {

        // Filter out ships that are not yours or your team's + are stealth ships + not detected + not deployed yet.
        const filteredShips = ships.filter((ship: Ship) =>
            !(window.shipManager.shouldBeHidden(ship))
        );

        if (window.gamedata.showLoS) {
            this._startHexRuler = payload.hex;
            mathlib.clearLosSprite();
        }

        /* ⭐⭐ NOTHING VISIBLE LEFT IN THE HEX MEANS THE CLICK BELONGS TO THE HEX (bug report
           2026-08-29, game 4321). Every unit here filtered out as hidden, so as far as the player
           can see they clicked empty space - and until this branch existed the click was simply
           swallowed and NOTHING happened, with no message.

           ⚠️ THE RULE IS onShipClicked's, VERBATIM, and the bug was that only IT had it. A hex with
           exactly ONE hidden unit in it routes through onShipClicked, whose first branch already
           says "hidden + a hex weapon selected -> target the hex". A hex with TWO or more arrived
           here instead, where filteredShips.length === 0 fell into the else below and was refused
           by its own `length > 0` guard. One hidden ship: works. Two: silently does nothing.

           A JUMP POINT IS WHERE THAT RELIABLY BITES, which is how it surfaced: units that fly into
           a vortex are removed at the END of the Movement phase but stay in the icon container at
           the vortex hex for the rest of the turn (destroyed, and hidden by shouldBeHidden), so by
           the Firing phase a used jump point is a stack of two, three or four invisible wrecks -
           and a Vortex Disruptor shot at that hex could never be declared. Arriving reinforcements
           stack on a blue exit for the same reason. It is NOT a vortex-specific fix: any hex weapon
           aimed at any hex holding several undetected stealth ships had the same hole.

           Left-click only, and no fall-through to onHexClicked: a RIGHT click on a hidden stack
           still does nothing (it opens a ship window, and there is no ship to open), and routing
           the whole click to onHexClicked would hand the Deployment and Movement phases a hex the
           player cannot see the contents of. Mirroring the one-ship rule changes nothing except the
           case that was broken. */
        if (filteredShips.length === 0) {
            if (payload.button !== 2 && this.selectedShip && window.weaponManager.hasHexWeaponsSelected()) {
                window.weaponManager.targetHex(this.selectedShip, payload.hex);
            }
            return;
        }

        if (filteredShips.length === 1) { //only one ship, we have to pretend the stealth ship(s) aren't on same hex!
            let ship = filteredShips[0] as Ship; // length checked just above
            if (payload.button === 2) {
                this.onShipRightClicked(ship);
            } else {
                this.onShipClicked(ship, payload);
            }
        } else {
            if (filteredShips.length > 0 && !window.gamedata.showLoS) this.showSelectFromShips(filteredShips, payload); //More than 1, but not 0.  Prevents graphic from appearing and indicating where hidden ships are.
        }
    };

    PhaseStrategy.prototype.onShipRightClicked = function (this: PhaseStrategy, ship: Ship) {

        if (window.shipManager.shouldBeHidden(ship)) return;  //Stealth equipped and undetected enemy, or not deployed yet - DK May 2025

        if (this.gamedata.isMyShip(ship)) {
            this.setSelectedShip(ship);
        }
        //Needs to have a separate method here, since this count as a hex clicked apparently.
        if (window.gamedata.showLoS) {
            this._startHexRuler = null; //reset start point on right-clicking ship
            mathlib.clearLosSprite();
        }

        this.shipWindowManager.open(ship);
    };

    PhaseStrategy.prototype.onShipClicked = function (this: PhaseStrategy, ship: Ship, payload: BoardPayload) {//30 June 2024 - DK - Added for Ally targeting.
        if (window.shipManager.shouldBeHidden(ship)){
            if(window.weaponManager.hasHexWeaponsSelected()){
                window.weaponManager.targetHex(this.selectedShip, payload.hex);
                return;
            }else{
                return;  //Stealth equipped and undetected enemy, or not deployed yet - DK May 2025
            }    
        }

        if (window.gamedata.showLoS) {
            this._startHexRuler = payload.hex;
            mathlib.clearLosSprite();
        }

        if (window.gamedata.rules && window.gamedata.rules.friendlyFire === 1) {
            if (this.gamedata.isMyShip(ship)) {
                this.selectShip(ship, payload);
            } else {
                this.targetShip(ship, payload);
            }
        } else {
            if (this.gamedata.isMyShip(ship) && (!this.gamedata.canTargetAlly(ship))) {
                this.selectShip(ship, payload);
            } else {
                this.targetShip(ship, payload);
            }
        }
    };

    PhaseStrategy.prototype.selectShip = function (this: PhaseStrategy, ship: Ship, payload: BoardPayload) {
        this.setSelectedShip(ship);
        this.showAppropriateHighlight();
        this.showAppropriateEW();
        if (!window.gamedata.showLoS) {
            let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn); //Don't show tooltip if ruler is on, as it blocks vision
            this.showShipTooltip(ship, payload, menu, false);
        }
    };

    //Whether `ship` may become the selected ship right now. The base rule is the one
    //onShipClicked applies to a map click: your own ships select, anything else routes to
    //targetShip instead. Phases with a tighter rule override this (MovementPhaseStrategy).
    //Exists so programmatic selection - onScrollToShip, which has no map click to push
    //through onShipClicked - obeys the same rule the player would hit on the board.
    PhaseStrategy.prototype.canSelectShip = function (this: PhaseStrategy, ship: Ship) {
        return this.gamedata.isMyShip(ship);
    };

    PhaseStrategy.prototype.setSelectedShip = function (this: PhaseStrategy, ship: Ship) {
        if (window.$(".confirm").length > 0) return;

        if (this.selectedShip) {
            //RE-selecting the ship that is already selected keeps its weapon selection. Clicking
            //your own ship is how you open its tooltip, and the tear-down/rebuild below would
            //otherwise unselect every weapon on the way through - so the INCOMING list opened with
            //nothing selected and manual interception could not be declared without picking the
            //weapons again (user report 2026-08-19). Only the weapon-unselect is skipped; the icon,
            //weapon list, movement UI and EW all still tear down and rebuild exactly as before.
            this.deselectShip(this.selectedShip, this.selectedShip === ship);
        }

        this.selectedShip = ship;
        this.shipIconContainer.getByShip(ship).setSelected(true, true);
        this.showAppropriateEW();

        if (this.shipTooltip) {
            this.shipTooltip.update(ship, this.selectedShip);
        }

        this.uiManager.showWeaponList({ ship: ship, gamePhase: window.gamedata.gamephase });

        //Mark, flash and scroll to this ship's row in the INFO tab's fleet list
        //(LOG_PANEL_REDESIGN_PLAN.md Stage 3). Guarded because the fleet list is a
        //game.php-only surface and this file is shared; it no-ops when the tab is hidden.
        if (window.fleetListManager) window.fleetListManager.revealShipRow(ship);

        this.syncChargeMarker();
        this.refreshSelectFromShips(); //the open picker's SELECTED row (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1)
    };

    /* keepWeapons: leave gamedata.selectedSystems alone. Passed ONLY by setSelectedShip when the
       ship being selected is the one already selected - see the note there. Every other caller
       omits it and gets the original clear-everything behaviour. */
    PhaseStrategy.prototype.deselectShip = function (this: PhaseStrategy, ship: Ship, keepWeapons: boolean | undefined) {
        this.shipIconContainer.getById(ship.id).setSelected(false);

        if (!keepWeapons) {
            window.gamedata.selectedSystems.slice(0).forEach(function (this: PhaseStrategy, selected: Weapon) {
                window.weaponManager.unSelectWeapon(this.selectedShip, selected);
            }, this);
        }

        this.selectedShip = null as unknown as Ship; // TYPE-ODDITY: null while nothing is selected (see the field)
        this.uiManager.hideWeaponList();
        if (window.gamedata.showLoS) mathlib.clearLosSprite();
        this.syncChargeMarker();
        this.refreshSelectFromShips(); //drop the SELECTED row (Stage 1); setSelectedShip redraws it after
    };

    /* THE CHARGE CROSSHAIR (OFFICERS_PLAN.md Stage 28; user request after play test 4509): while an Expert Warrior's ship is the selected
       ship, the unit its charge names wears a crosshair (ShipIcon.setChargeMarked) - which unit, and in which phases, is
       shipManager.movement.getChargeMarked's rule (Movement: the unit declared; Firing: the unit the charge holds against). One icon at a
       time, and nothing touched when nothing changed, so a selection change, a poll and every plotted step may all ask. A replay selects
       nothing; a strategy being deactivated takes it off through its deselect. */
    PhaseStrategy.prototype.syncChargeMarker = function (this: PhaseStrategy) {
        if (!this.shipIconContainer) return;
        this.syncWarLeaderMarkers(); //Stage 34 - asked at every moment this is
        let target = (!this.inactive && this.selectedShip && window.shipManager && window.shipManager.movement.getChargeMarked)
            ? window.shipManager.movement.getChargeMarked(this.selectedShip) : null;
        let icon = target ? this.shipIconContainer.getById(target.id) : null;
        if (icon === this.chargeMarkedIcon) return;
        let changed = false;
        if (this.chargeMarkedIcon) changed = this.chargeMarkedIcon.setChargeMarked(false);
        if (icon) changed = icon.setChargeMarked(true) || changed;
        this.chargeMarkedIcon = icon || null;
        if (changed && window.webglScene && window.webglScene.requestRender) window.webglScene.requestRender();
    };

    /* THE WAR LEADER CROSSHAIRS (OFFICERS_PLAN.md Stage 34): every unit an Expert War Leader of the viewer's team named this Firing phase -
       his wrath (red) or his center of glory (green), committed or waiting on his C&C - wears a crosshair (ShipIcon.setWarLeaderMarked) for
       the whole phase, whatever is selected: the wrath is every ship of his fleet's to use. Which units is officers.warLeaderMarks' rule.
       Never in a replay. Called from syncChargeMarker, so at every moment that is; nothing touched when nothing changed.
       ⚠️ What is on show is read off the ICONS (warLeaderMarkColour), never kept on the strategy: the icons outlive it, and the crosshairs a
       Waiting strategy put up after the Firing commit were left on into the next turn by the Initial Orders strategy that followed it, which
       held none of them (user, game 4523). The Charge's one needs no such care - it is only ever up while a ship is selected, and every
       strategy's deactivate deselects. */
    PhaseStrategy.prototype.syncWarLeaderMarkers = function (this: PhaseStrategy) {
        if (!this.shipIconContainer) return;
        let replay = typeof window.ReplayPhaseStrategy === 'function' && this instanceof window.ReplayPhaseStrategy;
        let marks = (!this.inactive && !replay && window.officers) ? window.officers.warLeaderMarks() : [];
        let wanted: Record<string, string> = {};
        marks.forEach(function (mark) {
            wanted[mark.unit] = mark.ability === 'wrath' ? window.UI.shipMovement.warLeaderWrathColour : window.UI.shipMovement.warLeaderGloryColour;
        });
        let changed = false;
        this.shipIconContainer.getArray().forEach(function (icon) {
            let colour = (icon.ship && wanted[icon.ship.id]) || null;
            if ((icon.warLeaderMarkColour || null) !== colour) changed = icon.setWarLeaderMarked(colour) || changed;
        });
        if (changed && window.webglScene && window.webglScene.requestRender) window.webglScene.requestRender();
    };

    PhaseStrategy.prototype.targetShip = function (this: PhaseStrategy, ship: Ship, payload: BoardPayload) {
        let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn);
        this.showShipTooltip(ship, payload, menu, false);
    };

    /*
    PhaseStrategy.prototype.targetShip = function (ship) {
        if (this.targetedShip) {
            this.untargetShip(this.targetedShip);
        }
        this.targetedShip = ship;
        this.shipIconContainer.getById(ship.id).setSelected(true);
    };

    PhaseStrategy.prototype.untargetShip = function (ship) {
        this.shipIconContainer.getById(ship.id).setSelected(false);
        this.targetedShip = null;
    };
    */

    PhaseStrategy.prototype.onMouseMoveEvent = function (this: PhaseStrategy, payload: BoardPayload) {
        let icons = getInterestingStuffInPosition.call(this, payload, this.gamedata.turn);

        // Initialize _lastHoveredHex if null
        if (!this._lastHoveredHex) this._lastHoveredHex = null;

        if (window.gamedata.showLoS) {
            // Only update _lastHoveredHex & showLoS if no icons (empty hex hover)
            if (icons.length === 0) {
                // Check if hex changed since last hover
                if (
                    !this._lastHoveredHex ||
                    this._lastHoveredHex.q !== payload.hex.q ||
                    this._lastHoveredHex.r !== payload.hex.r
                ) {
                    // Update with a copy of hex coords (avoid referencing the same object)
                    this._lastHoveredHex = { q: payload.hex.q, r: payload.hex.r };

                    mathlib.showLoS(this._startHexRuler, payload.hex);

                }
            } else {
                // If hovering a ship, reset _lastHoveredHex so next hex hover triggers showLoS
                this._lastHoveredHex = null;
            }
        }

        function doMouseOut(this: PhaseStrategy) {
            if (this.currentlyMouseOveredIds) {
                this.currentlyMouseOveredIds = null;
            }

            this.onMouseOutCallbacks = this.onMouseOutCallbacks.filter(function (callback) {
                callback();
                return false;
            });

            this.onMouseOutShips(window.gamedata.ships, payload);

            // Reset hovered hex to force rerun on next move
            this._lastHoveredHex = null;
        }

        if (icons.length === 0 && this.currentlyMouseOveredIds !== null) {
            doMouseOut.call(this);
            return;
        } else if (icons.length === 0) {
            return;
        }

        let mouseOverIds = icons.reduce(function (value: string, icon: ShipIcon) {
            return value + icon.shipId;
        }, '');

        if (mouseOverIds === this.currentlyMouseOveredIds) {
            return;
        }

        doMouseOut.call(this);

        this.currentlyMouseOveredIds = mouseOverIds;

        let ships = icons.map(function (this: PhaseStrategy, icon: ShipIcon) {
            return this.gamedata.getShip(icon.shipId);
        }, this);
        if (ships.length > 1) {
            this.onMouseOverShips(ships, payload);
        } else {
            this.onMouseOverShip(ships[0] as Ship, payload); // icons is non-empty here (returned above when empty)
        }
    };

    PhaseStrategy.prototype.onMouseOutShips = function (this: PhaseStrategy, ships: Ship | Ship[], payload: BoardPayload) {
        this.showAppropriateHighlight();
        this.showAppropriateEW();

        if (window.LosSprite) mathlib.clearLosSprite();

        //Both of these mutate the scene (mesh z, facing sprites, EW lines) outside the
        //animation list, so the render-loop invariant applies. A hover that ORIGINATES ON
        //THE CANVAS is masked: webglScene.mouseMove already requested a render for the same
        //event. A hover driven from the DOM — the hex picker's rows — produces no canvas
        //event at all, so without this the icon never actually redraws and the raise and
        //the heading/facing sprites simply never appear.
        if (window.webglScene) window.webglScene.requestRender();
    };

    PhaseStrategy.prototype.onMouseOverShips = function (this: PhaseStrategy, ships: Ship[], payload: BoardPayload) {
        // Filter out ships that are not visible or shouldn't show tooltips
        if (window.gamedata.showLoS) mathlib.showLoS(this._startHexRuler, payload.hex)

        const visibleShips = ships.filter((ship: Ship) => {
            if (window.shipManager.shouldBeHidden(ship)) return false;  //Enemy, stealth equipped and undetected, or not deployed yet - DK May 2025
            return true;
        });

        if (visibleShips.length === 0) return;

        if (this.shipTooltip && this.shipTooltip.isForAnyOf(visibleShips)) {
            return;
        }

        if (this.shipTooltip && this.shipTooltip.menu) {
            return;
        }

        if (!window.gamedata.showLoS) this.showShipTooltip(visibleShips, payload, null, true);
    };

    PhaseStrategy.prototype.onMouseOverShip = function (this: PhaseStrategy, ship: Ship, payload: BoardPayload) {

        if (window.gamedata.showLoS) mathlib.showLoS(this._startHexRuler, payload.hex);

        if (window.shipManager.shouldBeHidden(ship)) return;  //Enemy, stealth equipped and undetected, or not deployed yet - DK May 2025

        this.showAppropriateHighlight();
        this.showAppropriateEW();

        //trying to allow hex targeting more easily where there are friendly units located.
        let menu: ShipTooltipMenu | null = null;
        let hasHex = window.weaponManager.hasHexWeaponsSelected()
        if (hasHex && this.gamedata.isMyorMyTeamShip(ship)) {
            if (this.gamedata.gamephase == 3) {
                menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
            }
            if (this.gamedata.gamephase == 1) {
                let position = this.coordinateConverter.fromGameToHex(this.shipIconContainer.getByShip(ship).getPosition());
                menu = new window.ShipTooltipInitialOrdersMenu(this.selectedShip, ship, this.gamedata.turn, position);
            }
        }

        let icon = this.shipIconContainer.getById(ship.id);
        if (!this.shipTooltip || !this.shipTooltip.menu) {
            //this.showShipTooltip(ship, payload, null, true);            
            if (!window.gamedata.isTerrain(ship.shipSizeClass, ship.userid) && !window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, true);
        }

        if (this.shipTooltip && this.shipTooltip.ships.includes(ship) && this.shipTooltip.ships.length === 1) {
            this.shipTooltip.update(ship, this.selectedShip);
        }



        this.showShipEW(ship);
        icon.showSideSprite(true);
        icon.showBDEW();
        icon.showMDEW();
        icon.setHighlighted(true);

        //See the note in onMouseOutShips: setHighlighted raises the icon out of the pile
        //and shows its prow/movement sprites, which is a scene mutation and therefore has
        //to ask for a frame. Canvas-driven hovers get one for free from
        //webglScene.mouseMove; DOM-driven ones (the hex picker) do not.
        if (window.webglScene) window.webglScene.requestRender();
    };

    PhaseStrategy.prototype.showShipEW = function (this: PhaseStrategy, ship: Ship) {
        this.shipIconContainer.getByShip(ship).showEW();
        this.ewIconContainer.showForShip(ship);
    };

    PhaseStrategy.prototype.hideShipEW = function (this: PhaseStrategy, ship: Ship) {
        this.shipIconContainer.getByShip(ship).hideEW();
        this.ewIconContainer.hide();
    };

    PhaseStrategy.prototype.showShipTooltip = function (this: PhaseStrategy, ships: Ship | Ship[], payload: BoardPayload, menu: ShipTooltipMenu | null, hide: boolean, ballisticsMenu: ShipTooltipBallisticsMenu | undefined) {

        // Suppress hover tooltip while the SelectFromShips picker is open — they show overlapping info.
        // Click-driven tooltips (hide=false) must still appear; the picker routes ship clicks to onShipClicked,
        // which needs the persistent targeting tooltip.
        /*if (this.selectFromShips && hide) {
            return;
        }
        */

        if (this.shipTooltip) {
            this.hideShipTooltip(this.shipTooltip)
        }

        ships = ([] as Ship[]).concat(ships);

        let position: Offset | Point = payload.hex; // the hex, or the single ship's icon position
        if (ships.length === 1) {
            position = this.shipIconContainer.getByShip(ships[0] as Ship).getPosition();
        }

        if (!ballisticsMenu) {
            ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, false);
        }

        /* A card opened from a hex picker ROW docks to that picker (SHIP_TOOLTIP_REDESIGN_PLAN.md
           Stages 6-7): beside it on desktop, inside the sheet on touch. Only for the picker that is
           open right now and only for one unit - a stale dock from a replaced picker is ignored. */
        let dock = (payload && payload.dock && ships.length === 1 && payload.dock.picker === this.selectFromShips
            && !payload.dock.picker.destroyed) ? payload.dock : null;

        let shipTooltip = new window.ShipTooltip(this.selectedShip, ships, position, window.shipManager.systems.selectedShipHasSelectedWeapons(this.selectedShip), menu, payload.hex, ballisticsMenu, { dock: dock });

        this.shipTooltip = shipTooltip;
        //What the tooltip's own X presses. It has to route back through hideShipTooltip rather
        //than the tooltip's destroy(), or this.shipTooltip would keep pointing at a tooltip that
        //is no longer in the DOM and onMouseOverShip's `!this.shipTooltip.menu` guard would then
        //block every later tooltip. Same bound call the click / mouse-out callbacks below use, so
        //dismissing by X and dismissing by clicking the map are literally the same code path.
        shipTooltip.onClose = this.hideShipTooltip.bind(this, shipTooltip);
        this.onClickCallbacks.push(this.hideShipTooltip.bind(this, shipTooltip));

        if (hide) {
            this.onMouseOutCallbacks.push(this.hideShipTooltip.bind(this, shipTooltip));
        }

        /* An open hex picker keeps the tooltip clear of itself - from the moment the tooltip
           exists (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1 follow-up, user report 2026-11-09). The
           picker now stays open while the player clicks units elsewhere, and a tooltip for a unit
           beside the stack opened over the card, then jumped clear on the next mouse move over a
           row. Same call the picker makes on hover, zoom and scroll, so where it first appears
           is where it stays. Same JS task as the append, so no frame paints it in the way. */
        if (this.selectFromShips && !this.selectFromShips.destroyed
            && typeof this.selectFromShips.placeTooltipClear === 'function') {
            this.selectFromShips.placeTooltipClear();
        }

        // Mobile/Tablet specific logic: Highlight ships (shows direction sprites) when tooltip is shown
        // Only if not 'hide' (i.e. persistent tooltip from click/tap), to avoid highlighting on spurious touches/scrolling
        if (!hide && window.matchMedia("(pointer: coarse)").matches) {
            ships.forEach((ship: Ship) => {
                this.shipIconContainer.getByShip(ship).setHighlighted(true);
            });
        }
    };

    PhaseStrategy.prototype.showSelectFromShips = function (this: PhaseStrategy, ships: Ship[], payload: BoardPayload) {
        /* ONE PICKER AT A TIME. This used to come for free: the map click that opened a second
           picker had already closed the first through onClickCallbacks. A picker that survives
           clicks on units (Stage 1, below) survives exactly that click, so close it here. */
        if (this.selectFromShips) {
            this.hideSelectFromShips(this.selectFromShips);
        }

        let selectFromShips = new window.SelectFromShips(this.selectedShip, ships, payload, this)
        this.selectFromShips = selectFromShips;
        this.onClickCallbacks.push(this.onMapClickForSelectFromShips.bind(this, selectFromShips));
    };

    /* Does the hex picker stay open while the player works (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1)?
       Base: no - it closes on any map click, and when a row changes the selection, as it always
       has. InitialPhaseStrategy, PreFiringPhaseStrategy and FirePhaseStrategy answer yes: there
       the player selects each unit of a stack in turn and points its EW or weapons at units
       elsewhere, and reopening the picker after every one of those clicks was the cost.
       Movement keeps the old rule on purpose: units leave the hex as they plot, so the list goes
       stale. Deployment's actions destroy the picker by design. Waiting and Replay issue no orders. */
    PhaseStrategy.prototype.keepsSelectFromShipsOpen = function (this: PhaseStrategy) {
        return false;
    };

    /* The picker's onClickCallbacks entry. Truthy = stay registered for the next click (see the
       filter in onClickEvent); anything else is the one-shot discard every other entry is.
       `click` is onClickEvent's record. MovementPhaseStrategy runs the same list with no argument,
       which reads as "close" - its old behaviour. */
    PhaseStrategy.prototype.onMapClickForSelectFromShips = function (this: PhaseStrategy, selectFromShips: HexPicker, click: BoardClick | undefined) {
        //Replaced by a newer picker, or closed by its ✕ / Esc / a commit: this entry is spent.
        if (this.selectFromShips !== selectFromShips) return false;

        if (!selectFromShips.destroyed && click && click.landsOnUnit && this.keepsSelectFromShipsOpen()) return true;

        //Also the path for a picker that destroyed ITSELF (a selection outside the sticky phases,
        //a Deployment action): this is what clears the strategy's reference to it, as before.
        this.hideSelectFromShips(selectFromShips);
        return false;
    };

    //Redraw the open picker's rows - its SELECTED row (Stage 1). Safe with no picker, or a dead one.
    PhaseStrategy.prototype.refreshSelectFromShips = function (this: PhaseStrategy) {
        if (this.selectFromShips && typeof this.selectFromShips.refresh === 'function') {
            this.selectFromShips.refresh();
        }
    };

    PhaseStrategy.prototype.hideShipTooltip = function (this: PhaseStrategy, shipTooltip: ShipTooltip | null) {
        if (this.shipTooltip && this.shipTooltip === shipTooltip) {
            this.shipTooltip.destroy();
            this.shipTooltip = null;

            // Mobile/Tablet specific logic: Remove highlights when tooltip is hidden
            if (window.matchMedia("(pointer: coarse)").matches) {
                this.showAppropriateHighlight();
            }
        }
    };

    PhaseStrategy.prototype.hideSelectFromShips = function (this: PhaseStrategy, selectFromShips: HexPicker | null) {
        if (this.selectFromShips && this.selectFromShips === selectFromShips) {
            this.selectFromShips.destroy();
            this.selectFromShips = null;
        }
    };

    PhaseStrategy.prototype.repositionSelectFromShips = function (this: PhaseStrategy) {
        if (this.selectFromShips) {
            this.selectFromShips.reposition();
        }

        return true;
    };


    PhaseStrategy.prototype.repositionTooltip = function (this: PhaseStrategy) {
        if (this.shipTooltip) {
            this.shipTooltip.reposition();
        }

        return true;
    };

    PhaseStrategy.prototype.positionMovementUI = function (this: PhaseStrategy) {
        if (!this.movementUI) {
            return true;
        }

        const gamePosition = this.movementUI.icon.getPosition();
        let pos = this.coordinateConverter.fromGameToViewPort(gamePosition);
        let heading = mathlib.hexFacingToAngle(this.movementUI.icon.getLastMovement().heading);
        // TS only (3d-renderer): the 3D camera turns and tilts the board, so the UI turns to where the
        // ship points on screen (2D: the heading itself, as legacy)
        if (window.webglScene?.view3D === true) {
            // and it lies flat on the board, just over the ship's model (flatOverlay.ts); drawn over the scene, so in front of it
            const camera = this.coordinateConverter.camera;
            const flat = camera ? flatOverlayMatrix(camera, this.coordinateConverter.width, this.coordinateConverter.height,
                gamePosition, modelTop(this.movementUI.icon) + FLAT_UI_CLEARANCE * this.coordinateConverter.getHexDistance(), heading) : null;
            heading = screenHeading(this.coordinateConverter, gamePosition, heading);
            if (flat) {
                window.UI.shipMovement.reposition(pos, heading, matrix3dCss(flat));
                return true;
            }
        }

        window.UI.shipMovement.reposition(pos, heading);

        return true;
    };

    /* JUMP_POINTS_PLAN.md STAGE 2b - the vortex facing control.

       Raised by weaponManager.queueJumpPointOrder when a Jump Engine is aimed at a hex. Nothing is
       committed yet: this shows the control, anchors it to the target hex, and registers the
       click-away discard. The OK button calls the payload's own onConfirm, which is what actually
       builds the FireOrder.

       The one-shot discard rides onClickCallbacks - the same list showShipTooltip and
       showSelectFromShips use. Note the ORDER inside onClickEvent: the callback list is filtered
       and run BEFORE the click is dispatched to onHexClicked, so a click that opens a NEW
       declaration first discards the pending one, and the callback pushed here lands on the fresh
       array and survives to the next click. */
    PhaseStrategy.prototype.onVortexFacingRequested = function (this: PhaseStrategy, payload: VortexFacingPending) {
        /* CLOSE THE TOOLTIP THAT LAUNCHED THIS, exactly as onGateSignalRequested does below and for
           the same reason (user request 2026-08-24). The declaration can be started from the "Target
           selected weapons on hexagon" button in a ship tooltip, and that tooltip is anchored to a
           unit standing on or beside the very hex the facing ring lays itself out around - so it sits
           on top of the turn arrows and the OK button and the ring cannot be worked. The tooltip
           swallows its own mousedown/mouseup, so the click-away discard never fires for it here. */
        this.hideShipTooltip(this.shipTooltip);

        window.UI.vortexFacing.open(payload);
        this.positionVortexFacingUI();
        this.onClickCallbacks.push(this.hideVortexFacingUI.bind(this, payload));
    };

    //Token-matched (like hideShipTooltip): by the time this fires the transaction may already have
    //been closed by OK, or replaced by a newer one that must not be torn down by the old click.
    //Returns undefined so onClickCallbacks filters it out - it is a one-shot.
    PhaseStrategy.prototype.hideVortexFacingUI = function (this: PhaseStrategy, pending: VortexFacingPending) {
        if (window.UI.vortexFacing.isOpenFor(pending)) {
            window.UI.vortexFacing.close();
        }
    };

    PhaseStrategy.prototype.positionVortexFacingUI = function (this: PhaseStrategy) {
        if (!window.UI.vortexFacing.isOpen()) {
            return true;
        }

        window.UI.vortexFacing.reposition(this.coordinateConverter.fromGameToViewPort(window.UI.vortexFacing.getPosition()));

        return true;
    };

    /* JUMP_GATES_PLAN.md STAGE 3 - the fixed jump gate signal panel.

       The same three-part wiring the facing control above uses, and for the same reasons: show the
       panel, anchor it to the gate's hex, and register a ONE-SHOT click-away discard on
       onClickCallbacks (filtered and run BEFORE the click reaches onHexClicked, so a click that
       opens a new panel first discards the pending one).

       The tooltip that launched it is closed here rather than left standing: the button lives in
       the gate's own Initial Orders menu, which is drawn on the very hex this panel anchors to, so
       leaving it up would put two overlapping controls on one spot. */
    PhaseStrategy.prototype.onGateSignalRequested = function (this: PhaseStrategy, payload: GateSignalPending) {
        this.hideShipTooltip(this.shipTooltip);

        window.UI.gateSignal.open(payload);
        this.positionGateSignalUI();
        this.onClickCallbacks.push(this.hideGateSignalUI.bind(this, payload));
    };

    //Token-matched, exactly as hideVortexFacingUI is: by the time this fires the transaction may
    //have been closed by SIGNAL or replaced by a newer one that must not be torn down by the old
    //click. Returns undefined so onClickCallbacks filters it out - it is a one-shot.
    PhaseStrategy.prototype.hideGateSignalUI = function (this: PhaseStrategy, pending: GateSignalPending) {
        if (window.UI.gateSignal.isOpenFor(pending)) {
            window.UI.gateSignal.close();
        }
    };

    PhaseStrategy.prototype.positionGateSignalUI = function (this: PhaseStrategy) {
        if (!window.UI.gateSignal.isOpen()) {
            return true;
        }

        window.UI.gateSignal.reposition(this.coordinateConverter.fromGameToViewPort(window.UI.gateSignal.getPosition()));

        return true;
    };

    PhaseStrategy.prototype.redrawMovementUI = function (this: PhaseStrategy) {

        if (window.gamedata.waiting) return;

        if (!this.selectedShip) {
            return;
        }

        if (this.movementUI && this.movementUI.ship.movement.some(function (movement: MovementEntry) {
            return !movement.commit;
        })) {
            this.hideMovementUI();
            return;
        }

        this.drawMovementUI(this.selectedShip);
    };

    PhaseStrategy.prototype.drawMovementUI = function (this: PhaseStrategy, ship: Ship) {
        if (window.gamedata.waiting) return;

        let drawn = window.UI.shipMovement.drawShipMovementUI(ship, new window.ShipMovementCallbacks(ship, this.onShipMovementChanged.bind(this)));

        if (drawn === false) {
            this.movementUI = null;
            return;
        }

        this.movementUI = {
            element: window.UI.shipMovement.uiElement,
            ship: ship,
            icon: this.shipIconContainer.getByShip(ship),
            position: null
        };

        window.UI.shipMovement.show();
        this.positionMovementUI();
    };

    PhaseStrategy.prototype.hideMovementUI = function (this: PhaseStrategy) {
        window.UI.shipMovement.hide();
        this.movementUI = null;
    };

    PhaseStrategy.prototype.selectFirstOwnShipOrActiveShip = function (this: PhaseStrategy) {
        let ship = window.gamedata.getFirstFriendlyShip();
        //TODO: what about active ship?
        if (ship) {
            this.setSelectedShip(ship);
        }
    };

    PhaseStrategy.prototype.done = function (this: PhaseStrategy) {
        if (this.onDoneCallback) {
            this.onDoneCallback();
        }
    };

    PhaseStrategy.prototype.onSystemMouseOver = function (this: PhaseStrategy, payload: SystemPayload) {
        let ship = payload.ship;
        let system = payload.system;
        let element = payload.element;
        let showInfo = payload.showInfo !== false;

        if (showInfo) {
            this.showSystemInfo(ship, system, element, false, false, payload.craft);
        } else {
            this.hideSystemInfo();
        }

        //Ship (the hex-stack hover pseudo-system) has no arc of its own, but it still ENDS the
        //previous hover - so record the miss and let refreshSystemArcs redraw whatever is selected.
        this.hoveredArcSystem = (system instanceof window.Ship) ? null : { ship: ship, system: system };
        this.refreshSystemArcs();
    };

    PhaseStrategy.prototype.onSystemMouseOut = function (this: PhaseStrategy) {
        this.hoveredArcSystem = null;
        this.refreshSystemArcs();

        this.hideSystemInfo();
    };

    /* Structure arc indicator (STRUCTURE_ARCS_PLAN.md): the ship window's section health bars
       raise their OWN event rather than SystemMouseOver, so hovering a bar draws the section's
       facing wedge without disturbing the weapon-arc show/hide. Since 2026-11-08 it also opens the
       block's Structure card (below); the bar's own mouse-out takes both down. */
    PhaseStrategy.prototype.onStructureMouseOver = function (this: PhaseStrategy, payload: StructurePayload) {
        this.shipIconContainer.getArray().forEach(function (icon) {
            icon.hideStructureArcs();
        });

        /* Every bar raises its block's Structure card (user request 2026-11-08) - structure, armour, arc, criticals, and the
           Expert Targeter if one is posted there (OFFICERS_PLAN.md Stage 19), so the officers-only tooltip a bar used to raise
           for him alone is gone. */
        if (payload.element && payload.structure) {
            this.showSystemInfo(payload.ship, payload.structure, payload.element, false, true);
        }

        let icon = this.shipIconContainer.getByShip(payload.ship);
        if (!icon) return;

        icon.showStructureArc(payload.ship, payload.structure);
    };

    PhaseStrategy.prototype.onStructureMouseOut = function (this: PhaseStrategy) {
        this.shipIconContainer.getArray().forEach(function (icon) {
            icon.hideStructureArcs();
        });
        //only the bar's own card: a menu (or another system's hover) is left alone
        if (this.systemInfoState && this.systemInfoState.structureBar) this.hideSystemInfo();
    };

    /* Ship-window EW panel hover (2026-07-30): hovering the BDEW or Detect Mines row raises that
       ship's blanket / mine-detection area, the same overlay the map's own ship hover draws.

       Deliberately only sweeps what it raised itself: if the overlay was already up - the pointer
       came off the ship on the map, or a show-EW key is held - mouse-out leaves it alone instead of
       clearing a display this hover never created. showBDEW/showMDEW are no-ops when the ship has
       no rating (or, for mines, when none are on the board), hence testing the sprite afterwards
       rather than assuming one appeared. */
    PhaseStrategy.prototype.onEwRangeHover = function (this: PhaseStrategy, payload: EwRangeHoverPayload) {
        let icon = this.shipIconContainer.getById(payload.shipId);
        if (!icon) return;

        let mines = payload.type === 'MDEW';
        let sprite: 'MDEWSprite' | 'BDEWSprite' = mines ? 'MDEWSprite' : 'BDEWSprite';

        if (payload.active) {
            if (icon[sprite]) return; //already displayed by something else - not ours to sweep
            if (window.shipManager.shouldBeHidden(icon.ship)) return; //never draw an area at a hidden ship's position

            if (mines) {
                icon.showMDEW();
            } else {
                icon.showBDEW();
            }

            this.ewRangeHover = icon[sprite] ? { icon: icon, type: payload.type } : null;
            return;
        }

        if (!this.ewRangeHover || this.ewRangeHover.icon !== icon || this.ewRangeHover.type !== payload.type) return;
        this.ewRangeHover = null;

        if (mines) {
            icon.hideMDEW();
        } else {
            icon.hideBDEW();
        }
    };

    PhaseStrategy.prototype.createReplayUI = function (this: PhaseStrategy, gamedata: GameData) {
        this.replayUI = new window.ReplayUI().activate();
    };

    PhaseStrategy.prototype.changeAnimationStrategy = function (this: PhaseStrategy, newAnimationStartegy: AnimationStrategy) {
        this.animationStrategy && this.animationStrategy.deactivate();
        this.animationStrategy = newAnimationStartegy;
        this.animationStrategy.activate();
    };

    function getInterestingStuffInPosition(this: PhaseStrategy, payload: BoardPayload, turn: number): ShipIcon[] {
        // 3D view: the mouse is on a ship's model (webglScene pickModel), that ship alone
        if (payload.pickedShipId !== undefined) {
            const picked = this.shipIconContainer.getById(payload.pickedShipId);
            const icons = picked ? usableIcons([picked], turn) : [];
            if (icons.length > 0) return icons;
        }
        return usableIcons(this.shipIconContainer.getIconsInProximity(payload), turn);
    }

    function usableIcons(found: ShipIcon[], turn: number): ShipIcon[] {
        return found.filter(function (icon: ShipIcon) {
            let turnDestroyed = window.shipManager.getTurnDestroyed(icon.ship);
            if (turnDestroyed !== null && turnDestroyed < turn) return false;
            //Stage 7 (Hangar Ops): a flight queued for deployment-phase dock has
            //its icon hidden but the icon object remains in the container with
            //its old position. Without filtering it here, clicks on the vacated
            //hex resolve to the hidden flight and get dropped by
            //shouldBeHidden()-checks downstream — preventing other ships from
            //being deployed to the same hex.
            if (icon.ship && icon.ship.pendingDeployDock) return false;
            //LCV Rails: same for an LCV queued to deploy-dock onto a rail.
            if (icon.ship && icon.ship.pendingLcvDeployDock) return false;
            /* A JUMP VORTEX IS A MARKER, NOT A UNIT (JUMP_POINTS_PLAN.md Stage 4 feedback).
               It is unselectable terrain with nothing to target and nothing to open, but while it
               sat in this sweep it shared a hex with whatever flew into it and broke both halves
               of that hex's interaction: a click became a two-icon stack, so selecting your own
               ship in a vortex hex went through the hex picker with the vortex listed in it; and a
               hover flipped between the two icons (getIconsInProximity returns only the CLOSEST
               when zoomed past ~0.33), and every flip back to the ship ran ShipTooltip.update,
               which empties .buttons and rebuilds the menu - so the Jump Out button was torn down
               and recreated under the cursor. Dropping the vortex here fixes both at once: the
               hex reads as holding exactly the units that are really in it. */
            /* EITHER KIND (REINFORCEMENTS_PLAN.md §4 Stage 3). This is the strongest case on the
               list for matching an exit too: arriving reinforcements deliberately STACK in
               the exit hex, so if it stayed in this sweep every arrival-hex click would go
               through the stack picker with the vortex listed in it, and every hover would tear
               down and rebuild the tooltip - exactly the two symptoms described above, on the
               one hex where several units are guaranteed to be sharing space. */
            if (icon.ship && window.shipManager.movement.isAnyJumpVortex(icon.ship)) return false;
            //The Dust Zone's unit: never in a hex anyone can click (shipManager.isHiddenUnit).
            if (icon.ship && window.shipManager.isHiddenUnit(icon.ship)) return false;
            return true;
        });
    }

    PhaseStrategy.prototype.setPhaseHeader = function (this: PhaseStrategy, name: string | false, shipName: string | undefined) {

        if (name === false) {
            window.jQuery("#phaseheader").hide();
            return;
        }

        if (!shipName) {
            shipName = "";
        }

        //The bar (user 2026-12-17): a TURN n badge, the phase name and the moving ship. The trailing colon of "MOVEMENT:"-style names is the old one-line layout's.
        window.$("#phaseheader .turn.value").html('<span class="fv-turnword">TURN </span>' + Number(this.gamedata.turn)); //the word goes on small screens (tactical.css)
        //" ORDERS" in its own span: small screens drop it (tactical.css), and the moving ship's name, before the phase shortens
        window.$("#phaseheader .phase.value").html(String(name).replace(/:\s*$/, "").replace(/(\s+ORDERS)$/i, '<span class="fv-phaseword">$1</span>'));
        window.$("#phaseheader .activeship.value").html(shipName);
        window.$("#phaseheader").show();
    };

    PhaseStrategy.prototype.onShipEwChanged = function (this: PhaseStrategy, payload: ShipPayload) {
        let ship = payload.ship;

        if (this.shipTooltip) {
            this.shipTooltip.update(ship, this.selectedShip);
        }

        this.shipIconContainer.getByShip(ship).consumeEW(ship);
        this.ewIconContainer.updateForShip(ship);
        this.shipWindowManager.update();
        if (this.selectedShip === ship) this.uiManager.showWeaponList({ ship: ship, gamePhase: window.gamedata.gamephase }); //the EW box beside the icons
        this.refreshSelectFromShips(); //the open picker's "OEW n" badges (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 5)
    };

    PhaseStrategy.prototype.onShipMovementChanged = function (this: PhaseStrategy, payload: ShipPayload) {
        let ship = payload.ship;
        this.shipIconContainer.getByShip(ship).consumeMovement(ship.movement);
        if (this.animationStrategy) {
            this.animationStrategy.shipMovementChanged(ship);
        }
        this.ballisticIconContainer.updateLinesForShip(ship, this.shipIconContainer);
        this.redrawMovementUI(ship);

        /* WALKERS OF SIGMA-957 (Stage 7): a Net's field is a function of where the whole formation
           stands, so any plotted step can change it - including a step by a ship with no Net of its
           own, because the corridor tie-break counts enemy units standing in the candidate hexes.
           ⚠️ Gated on there being a Net on the board at all: this is one of the busiest handlers in
           the client (every hex of every plotted move) and buildEdfNetPreview walks every icon. */
        if (PhaseStrategy.anyEdfNetPresent()) this.syncEdfNetPreview();
        //...and in Deployment, a unit stepping off its off-map marker onto the board starts drawing
        //its field disc (isOffBoardForEdf). Deployment only: no other phase has a unit on a 'start' row.
        if (this.gamedata && this.gamedata.gamephase == -1) {
            this.syncAllEdfFields();
            //Likewise a terrain unit being placed or turned: its footprint follows it (kicked below).
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) this.ballisticIconContainer.refreshTerrainHexes(this.gamedata);
        }

        // Mirror movement to attached units (e.g. pods) - DK 04/26
        if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) {
            for (let attachedId in ship.hasAttached) {
                let location = ship.hasAttached[attachedId];
                let attachedShip = window.gamedata.getShip(attachedId);

                if (!attachedShip || attachedShip.detached || window.shipManager.isDestroyed(attachedShip)) continue;

                let newMovements: MovementEntry[] = [];
                // 1. Maintain the pod's movement history for previous turns
                for (const move of getMoves(attachedShip)) {
                    if (move.turn < window.gamedata.turn) {
                        newMovements.push(move);
                    }
                }

                // Prefer the precise entry-side offset recorded at attach time; fall back to
                // the location-derived offset for in-progress games attached before this change.
                let locOffset = (ship.hasAttachedFacing && ship.hasAttachedFacing[attachedId] !== undefined)
                    ? ship.hasAttachedFacing[attachedId]
                    : window.shipManager.movement.getAttachedFacingOffset(location);
                let facingAdjustment = window.shipManager.movement.isRolled(ship) ? 3 : 0;

                // 2. Clone parent movements for the CURRENT turn
                for (let i = 0; i < ship.movement.length; i++) {
                    let move = ship.movement[i] as MovementEntry; // i < length
                    if (move.turn != window.gamedata.turn) continue;

                    let attachedMove = JSON.parse(JSON.stringify(move));
                    attachedMove.id = -1;
                    attachedMove.type = "attached";
                    attachedMove.facing = mathlib.addToHexFacing(move.facing, locOffset + facingAdjustment);
                    newMovements.push(attachedMove);
                }

                attachedShip.movement = newMovements;

                // Refresh the pod's visual state
                this.shipIconContainer.getByShip(attachedShip).consumeMovement(attachedShip.movement);
                if (this.animationStrategy) {
                    this.animationStrategy.shipMovementChanged(attachedShip);
                }
                this.ballisticIconContainer.updateLinesForShip(attachedShip, this.shipIconContainer);
            }
        }

        this.syncChargeMarker(); //an Expert Warrior's charge declared or taken back (OFFICERS_PLAN.md Stage 28)

        // Idle render-loop gating (perf #2): consumeMovement above mutates the icon's
        // facing/position in the THREE scene outside the animation list, so we must kick
        // the render budget or it won't paint until the next input. Surfaced by combat
        // pivots in the Fire phase, where the icon didn't reface until the mouse moved.
        if (window.webglScene && window.webglScene.requestRender) {
            window.webglScene.requestRender();
        }
    };

    PhaseStrategy.prototype.onShowAllEW = function (this: PhaseStrategy, payload: KeyPayload) {
        showGlobalEW.call(this, window.gamedata.ships, payload);
    };

    PhaseStrategy.prototype.onShowFriendlyEW = function (this: PhaseStrategy, payload: KeyPayload) {
        showGlobalEW.call(this, window.gamedata.ships.filter(function (ship: Ship) { return window.gamedata.isMyOrTeamOneShip(ship) }), payload);
    };

    PhaseStrategy.prototype.onShowEnemyEW = function (this: PhaseStrategy, payload: KeyPayload) {
        showGlobalEW.call(this, window.gamedata.ships.filter(function (ship: Ship) { return !window.gamedata.isMyOrTeamOneShip(ship) }), payload);
    };

    PhaseStrategy.prototype.showAppropriateEW = function (this: PhaseStrategy) {
        this.shipIconContainer.getArray().forEach((icon) => {
            icon.hideEW();
            icon.hideBDEW();
            icon.hideMDEW();
        });

        this.ewIconContainer.hide();
        if (this.selectedShip) {
            this.showShipEW(this.selectedShip);
        }
    }

    PhaseStrategy.prototype.showAppropriateHighlight = function (this: PhaseStrategy) {
        this.shipIconContainer.getArray().forEach((icon) => {
            icon.showSideSprite(false);
            icon.setHighlighted(false);
        })

        if (this.selectedShip) {
            this.shipIconContainer.getByShip(this.selectedShip).setSelected(true, true);
        }
    }

    function showGlobalEW(this: PhaseStrategy, ships: Ship[], payload: KeyPayload) {
        if (payload.up) {
            this.showAppropriateEW();
        } else {
            ships.forEach(function (this: PhaseStrategy, ship: Ship) {
                let icon = this.shipIconContainer.getById(ship.id);
                this.ewIconContainer.showByShip(ship);
                icon.showEW();
                icon.showBDEW();
                icon.showMDEW();
            }, this);
        }
    }

    PhaseStrategy.prototype.onSystemDataChanged = function (this: PhaseStrategy, payload: SystemDataChangedPayload) {
        let ship = payload.ship;
        let system = payload.system;

        //Declaring or withdrawing an order is a SystemDataChanged, so this is where a declared-area
        //overlay appears and disappears in response to the player - see syncDeclaredAreas.
        this.syncDeclaredAreas(ship);

        /* Boosting, unboosting, deactivating or reactivating an Energy Draining Field resizes or
           removes its map disc IMMEDIATELY, so the player can see what double power buys - and
           what switching the field off costs - while they still have the option (user requests
           2026-09-05). Every one of those paths (power.clickPlus / clickMinus / onOfflineClicked /
           onOnlineClicked / offlineAll / onlineAll) raises SystemDataChanged, which is what makes
           this the seam.

           ⚠️ GATED, because this handler is one of the busiest in the file - every weapon
           selection and every other system's power click lands here - and syncAllEdfFields walks
           every icon on the board. (The sweep would still be cheap: showEdfField rebuilds nothing
           when the disc it would draw is already up, and syncAllEdfFields only wakes the render
           loop on a reported change. Cheap is not free.)

           ⚠️ TWO SHAPES OF PAYLOAD, and testing only the first would miss half the feature:
           the per-system clicks send {ship, system}, but offlineAll / onlineAll - the "all systems
           of this name" buttons in SystemInfoButtons and SystemPowerSettings, which an EDF is as
           eligible for as anything else - send {ship} alone. Falling back to "does this ship carry
           a field" keeps the gate exact rather than widening it to every systemless event. */
        if (system ? system.name === 'EnergyDrainingField' : PhaseStrategy.shipCarriesEdf(ship)) {
            this.syncAllEdfFields();
        }

        /* The Net's half of the same request. Deactivating a Net drops it out of the formation
           entirely - its corridors go, and a ring it was closing stops being an area - so the
           preview has to answer the click, not the commit. It also reacts to an EDF being
           switched: a disc is part of the coverage the fill cap counts against.
           ⚠️ Same two payload shapes, same reason - see above. */
        if (PhaseStrategy.anyEdfNetPresent()
            && (system ? (system.name === 'EnergyDrainingNet' || system.name === 'EnergyDrainingField') : true)) {
            this.syncEdfNetPreview();
        }

        /* WALKERS_OF_SIGMA_PLAN.md 3.9 - the Sensor Charge course overlay. Declaring a waypoint
           goes through onHexTargeted, which rebuilds everything; the three things that DON'T are
           withdrawing a waypoint, selecting the transceiver and unselecting it, and all three land
           here. Selection is what the blue reachable-ray fan is gated on, so without this the rays
           would appear only after the next poll and linger after the weapon was put away.
           ⚠️ Gated on the system, and cheaply: this handler is one of the busiest in the file. The
           systemless payload shape (offlineAll / onlineAll) is deliberately NOT covered - a
           transceiver taken offline still has its course drawn until the next poll, which is a
           cosmetic lag rather than a wrong answer. */
        if (system && system.name === 'SensorChargeTransceiver'
            && this.ballisticIconContainer && this.ballisticIconContainer.refreshSensorChargeCourses) {
            this.ballisticIconContainer.refreshSensorChargeCourses(this.gamedata);
        }

        if (this.selectedShip === ship) {
            this.uiManager.showWeaponList({ ship: ship, gamePhase: window.gamedata.gamephase })
        }

        /* The pinned card's weapon strip follows the selected ship's weapons (a firing mode changed in the menu its
           right click opened: the hit chances change). The strip is rebuilt, so a menu opened from one of its icons
           is handed the new icon of the same weapon - the old one is gone and would place the menu at 0,0. */
        if (this.shipTooltip && this.selectedShip === ship) {
            this.shipTooltip.refreshWeapons();
            let opened = this.systemInfoState && this.systemInfoState.element;
            if (opened instanceof HTMLElement && !opened.isConnected) {
                let again = currentStripIcon(opened);
                if (again && this.systemInfoState) this.systemInfoState.element = again;
            }
        }

        if (this.systemInfoState) {
            this.showSystemInfo(ship, this.systemInfoState.system, this.systemInfoState.element, this.systemInfoState.menu, this.systemInfoState.structureBar, this.systemInfoState.craft);
        }

        //Keep an open tooltip in step, the way onShipEwChanged does: toggling a Shading Field /
        //Cloaking Device in the Pre-Turn phase moves the tooltip's Detected/Undetected line
        //(shipManager.getStealthToggleForecast) and it would otherwise hold the old answer until
        //the pointer left the ship and came back. Deliberately narrow - a forecast only exists for
        //an own stealth ship during gamephase -1 - so the many other SystemDataChanged callers
        //(weapon selection, power) don't start rebuilding a hovered tooltip out from under
        //whatever the player is clicking in it.
        if (this.shipTooltip && ship && ship.trueStealth
            && this.shipTooltip.ships.length === 1 && this.shipTooltip.ships.includes(ship)
            && window.shipManager.getStealthToggleForecast(ship) !== null) {
            this.shipTooltip.update(ship, this.selectedShip);
        }

        //Manual interception: every clickable hit chance in the INCOMING list is computed against
        //the CURRENT weapon selection, so selecting or unselecting an interceptor has to re-render
        //them - otherwise the row goes on answering with the selection it was BUILT with, and
        //reports "No interceptor selected" at a weapon the player can plainly see is selected
        //(user report 2026-08-19). Both paths land here, and both now arrive AFTER
        //gamedata.selectedSystems has actually changed: selectWeapon and unSelectWeapon each fire
        //SystemDataChanged once their push/splice is done. (They did not always - see the ordering
        //note in weaponManager.selectWeapon for why the WeaponSelected event cannot carry this.)
        //
        //The tooltip's other two selection-dependent halves are refreshed the same way (user
        //report 2026-08-24). The TARGETING list is the selection's own arcs and hit chances, and
        //the button row's conditions (hasWeaponsSelected, hasHexWeaponsSelected, FFWeaponSelected,
        //hasSplitWeaponFiringOrder) each ask what is selected - so emptying the selection has to
        //take "Target Weapons" and "Remove a Firing Order" away with it, and refilling it has to
        //bring them back, rather than leaving buttons that do nothing when clicked.
        //
        //None of this goes through ShipTooltip.update(), which would rebuild the name and re-run
        //the whole single-ship body; these three redraw only what actually depends on the
        //selection. Weapon selection is driven from the weapon list and the ship window, never
        //from inside the tooltip, so nothing here moves under the pointer that put it there - and
        //a button that redraws itself from its OWN click is already the norm (see the note on
        //ShipTooltip.refreshButtons).
        //
        //Both are unphased on purpose - they render whatever createForSingleShip would render
        //right now, and hide themselves when nothing is selected - and so, now, is the INCOMING
        //rebuild below, for the two phases in which that list can go stale under an open tooltip.
        if (this.shipTooltip && typeof this.shipTooltip.refreshTargeting === 'function') {
            this.shipTooltip.refreshTargeting();
        }

        if (this.shipTooltip && typeof this.shipTooltip.refreshButtons === 'function') {
            this.shipTooltip.refreshButtons();
        }

        //The open picker's "⌖ target" badges (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 5): declaring and
        //withdrawing a fire order both land here. refresh() rebuilds nothing unless a row changed,
        //which matters - this handler also fires on every weapon click.
        this.refreshSelectFromShips();

        /* The INCOMING list, for the two phases that can change it while a tooltip is open:
           Firing (3), where interception is declared against these shots, and INITIAL ORDERS (1),
           where the shots themselves are declared and withdrawn (user request 2026-09-10).
           Withdrawing a ballistic order raises SystemDataChanged from removeFiringOrder /
           removeFiringOrderMulti / removeFiringOrderAll, and the map icon already answers it via
           ballisticIconContainer.consumeGamedata below - but the TARGET's open tooltip went on
           listing a missile that no longer existed until the pointer left the ship and came back.
           The event names the SHOOTER and the tooltip is usually the target's, so this deliberately
           does not test the ship: the menu re-runs getAllBallisticsAgainst for whatever it is
           showing, which is the only thing that can answer "is that shot still declared".
           Still gated rather than unphased: this handler is one of the busiest in the file, and in
           every other phase the list is a read-only record of shots already in the air. */
        if ((window.gamedata.gamephase === 1 || window.gamedata.gamephase === 3)
            && this.shipTooltip && this.shipTooltip.ballisticsMenu
            && typeof this.shipTooltip.ballisticsMenu.refresh === 'function') {
            this.shipTooltip.ballisticsMenu.refresh();
        }

        if (system
            && (system.ballistic
                || system.hextarget //same for direct fire hextarget weapons - they use ballistic highlight...
                || system.canSplitShots //same for weapon that split shots, ballistic icons used to track these.
                || system.abductionMaxPower //WALKERS §3.18: a Walker drive's abduction draws a ballistic marker and line, but the drive is not ballistic - without this CANCEL left both on the map (play test 4352)
            )
        ) {
            this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
        }

        //Selecting AND unselecting a weapon both land here - selectWeapon and unSelectWeapon each
        //fire SystemDataChanged once the selection array has changed - so this is the seam that
        //puts a selected system's arc up and takes it down again. See refreshSystemArcs; it
        //keeps the hovered arc, so running here while the pointer is still on the icon that was
        //just clicked changes nothing.
        this.refreshSystemArcs();

        this.shipWindowManager.update();
    }

    PhaseStrategy.prototype.onSystemClicked = function (this: PhaseStrategy, payload: SystemPayload) {
        let ship = payload.ship;
        let system = payload.system;
        let element = payload.element;

        if (this.systemInfoState && this.systemInfoState.system === system && this.systemInfoState.menu) {
            this.hideSystemInfo(true);
            return;
        }

        /* ⭐⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md §3 (Item 5) - A REINFORCEMENT WAITING IN HYPERSPACE
           IS THE ONE EXCEPTION, and it was this line that made the reported symptom ("I can bring
           up the shipWindow but none of the systems I click on respond during Initial Orders"):
           the click was swallowed here, before showSystemInfo, so the system menu never opened at
           all. A unit in hyperspace answers 999 to getTurnDeployed, exactly as a surrendered fleet
           does, so it was caught by the same guard that stops a late-slot ship being fiddled with
           while it stands at its entry hex.

           The guard is right for everything else and stays. canManagePowerFromHyperspace is
           narrow: my own reinforcement, no arrival turn yet, Initial Orders, not a replay - see
           its comment in ships.js, including why it is a POWER permission and not an EW one. */
        if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn
            && !window.shipManager.canManagePowerFromHyperspace(ship)) return;

        this.showSystemInfo(ship, system, element, true);
        PhaseStrategy.prototype.onSystemDataChanged.call(this, { ship: ship, system: system });
    };

    PhaseStrategy.prototype.onHexTargeted = function (this: PhaseStrategy, payload: HexTargetedPayload) {
        this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
        this.shipWindowManager.update();

        if (this.selectedShip === payload.shooter) {
            this.uiManager.showWeaponList({ ship: payload.shooter, gamePhase: window.gamedata.gamephase })
        }
    };

    PhaseStrategy.prototype.onShipTargeted = function (this: PhaseStrategy, payload: ShipTargetedPayload) {
        /*        if (payload.weapons.some(function(weapon) {return weapon.ballistic})) {
                    this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
                }
        */

        if (payload.weapons.some(function (weapon: Weapon) {
            return weapon.ballistic || weapon.canSplitShots || weapon.abductionMaxPower; //abduction: see onSystemDataChanged
        })) {
            this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
        }

        if (this.selectedShip === payload.shooter) {
            this.uiManager.showWeaponList({ ship: payload.shooter, gamePhase: window.gamedata.gamephase })
        }

        if (this.shipTooltip && this.shipTooltip.ships.includes(payload.target) && this.shipTooltip.ships.length === 1) {
            this.shipTooltip.update(payload.target, this.selectedShip);
        }

        this.shipWindowManager.update();
    };

    PhaseStrategy.prototype.onSplitOrderRemoved = function (this: PhaseStrategy, payload: SplitOrderRemovedPayload) {

        if (this.shipTooltip && this.shipTooltip.ships.includes(payload.target) && this.shipTooltip.ships.length === 1) {
            this.shipTooltip.update(payload.target, this.selectedShip);
        }

        this.shipWindowManager.update();
    };

    PhaseStrategy.prototype.onToggleFriendlyBallisticLines = function (this: PhaseStrategy, payload: KeyPayload) {
        toggleBallisticLines.call(this, window.gamedata.ships.filter(function (ship: Ship) { return window.gamedata.isMyOrTeamOneShip(ship) }), payload);
    };

    PhaseStrategy.prototype.onToggleEnemyBallisticLines = function (this: PhaseStrategy, payload: KeyPayload) {
        toggleBallisticLines.call(this, window.gamedata.ships.filter(function (ship: Ship) { return !window.gamedata.isMyOrTeamOneShip(ship) }), payload);
    };

    PhaseStrategy.prototype.onShowAllBallistics = function (this: PhaseStrategy, payload: KeyPayload) {
        showAllBallisticLines.call(this, window.gamedata.ships, payload);
    };

    PhaseStrategy.prototype.onShowFriendlyBallistics = function (this: PhaseStrategy, payload: KeyPayload) {
        showAllBallisticLines.call(this, window.gamedata.ships.filter(function (ship: Ship) { return window.gamedata.isMyOrTeamOneShip(ship) }), payload);
    };

    PhaseStrategy.prototype.onShowEnemyBallistics = function (this: PhaseStrategy, payload: KeyPayload) {
        showAllBallisticLines.call(this, window.gamedata.ships.filter(function (ship: Ship) { return !window.gamedata.isMyOrTeamOneShip(ship) }), payload);
    };

    PhaseStrategy.prototype.onToggleLoS = function (this: PhaseStrategy, payload: KeyPayload) {
        if (payload.up) return;

        if (!window.gamedata.showLoS) {
            window.gamedata.showLoS = true;
            const hex = this._lastHoveredHex || { q: 0, r: 0 };
            mathlib.showLoS(this._startHexRuler, hex);
        } else {
            window.gamedata.showLoS = false;
            this._startHexRuler = null; //reset.            
            mathlib.clearLosSprite();
        }

        window.dispatchEvent(new CustomEvent("LoSToggled"));
    };

    PhaseStrategy.prototype.onToggleHexNumbers = function (this: PhaseStrategy, payload: KeyPayload) {

        if (payload.up) return; // Prevent repeating on key hold or keyup

        let scene = window.webglScene.scene;
        this.ballisticIconContainer.createHexNumbers(scene);
        window.dispatchEvent(new CustomEvent("HexNumbersToggled"));
    };

    PhaseStrategy.prototype.onToggleBackground = function (this: PhaseStrategy, payload: KeyPayload) {
        if (payload.up) return;
        window.dispatchEvent(new CustomEvent("BackgroundToggled"));
    };

    //Escape by default (Settings.CloseAllWindows): every ship window, the ship tooltip, the
    //system info panel and the hex stack picker come down in one press. The picker's own Esc
    //closes it and lets the key carry on to here, so the rest follow it. A confirm dialog
    //over the map owns the key - nothing beneath it is torn down.
    PhaseStrategy.prototype.onCloseAllWindows = function (this: PhaseStrategy, payload: KeyPayload) {
        if (payload.up) return;
        if (window.$(".confirm:visible").length) return;

        this.hideShipTooltip(this.shipTooltip);
        this.hideSelectFromShips(this.selectFromShips);
        this.hideSystemInfo(true);
        this.shipWindowManager.closeAll();
        //same sweep onCloseShipWindow does - a window closed under the cursor leaves its wedge
        this.onStructureMouseOut();
    };

    function toggleBallisticLines(this: PhaseStrategy, ships: Ship[], payload: KeyPayload) {
        this.ballisticIconContainer.toggleBallisticLines(ships);
        if (!this.gamedata.replay) this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
    };

    function showAllBallisticLines(this: PhaseStrategy, ships: Ship[], payload: KeyPayload) {
        if (payload.up) {
            this.ballisticIconContainer.hideLines(ships);
        } else {
            this.ballisticIconContainer.showLines(ships);
        }
        if (!this.gamedata.replay) this.ballisticIconContainer.consumeGamedata(this.gamedata, this.shipIconContainer);
    }


    return PhaseStrategy;
}

/** How far ahead of the ship (game units) screenHeading looks: short, so perspective barely bends it. */
const SCREEN_HEADING_AHEAD = 10;

/**
 * The direction a board heading (degrees, game facing: 0 = +x, clockwise on the 2D screen) has on
 * screen, in CSS rotate() degrees (0 = right, clockwise), 0..360: the ship's position and a point
 * just ahead of it along the heading, both projected through the converter's camera. In 2D this is
 * the heading again; in 3D it follows the camera's turn and tilt.
 */
/** The flat movement UI's height over the top of the ship's model, in hexes (positionMovementUI). */
const FLAT_UI_CLEARANCE = 0.1;

/** The top of a ship's 3D model (world z; 0 without a model). */
function modelTop(icon: ShipIcon): number {
    const shown = window.webglScene?.shipModels?.modelOf(icon as never);
    if (!shown) return 0;
    const top = new Box3().setFromObject(shown.model).max.z;
    return Number.isFinite(top) ? Math.max(0, top) : 0;
}

export function screenHeading(converter: { fromGameToViewPort(pos: { x: number; y: number }): { x: number; y: number } }, position: { x: number; y: number }, heading: number): number {
    const radians = heading * Math.PI / 180;
    // game y is up, the screen's down: a clockwise heading is -y in game units
    const ahead = { x: position.x + Math.cos(radians) * SCREEN_HEADING_AHEAD, y: position.y - Math.sin(radians) * SCREEN_HEADING_AHEAD };
    const from = converter.fromGameToViewPort(position);
    const to = converter.fromGameToViewPort(ahead);
    const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
    return (angle + 360) % 360;
}
