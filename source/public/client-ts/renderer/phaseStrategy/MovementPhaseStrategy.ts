// Port of client/renderer/phaseStrategy/MovementPhaseStrategy.js (published as window.MovementPhaseStrategy). Movement orders: the active ship, thrust assignment, not-yet-moved markers and movement-group badges.
//
// A constructor function, as in the legacy file. createMovementPhaseStrategy(BasePhaseStrategy) is the legacy IIFE: it builds
// its prototype from PhaseStrategy's while loading, so the loader passes that in; everywhere else the
// legacy code named PhaseStrategy at call time, so those uses read window.PhaseStrategy. Ported by the
// checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13).
import { screenHeading, type PhaseStrategy, type PhaseStrategyConstructor } from './PhaseStrategy';
import type { Ship } from '../../model/ship';
import type { GameData } from '../../types/gamedata';
import type { BoardPayload, ShipPayload } from '../../types/events';
import type { ShipIcon } from '../icon/ShipIcon';
import type { ShipThrustProps } from '../../UI/reactJs/shipThrust/ShipThrust';

/* The thrust panel's state: ShipThrust's props (onAssignThrust builds it from the AssignThrust payload). */
export type ShipThrustUIState = ShipThrustProps;
/* shipManager.movement's "AssignThrust" event payload (movement.ts updateAssignThrust), or false to close the panel. */
export type AssignThrustPayload = Omit<ShipThrustProps, 'position' | 'rotation'> | false;
/* refreshNotMovedMarkers' per-hex badge. */
interface NotMovedHexEntry { icon: ShipIcon; group: number; mixed: boolean }

export interface MovementPhaseStrategy extends PhaseStrategy {
    shipThrustUIState: ShipThrustUIState | null;
    refreshNotMovedMarkers(): void;
    onAssignThrust(payload: AssignThrustPayload): void;
    repositionThrustUi(): boolean;
    /** The thrust ring was last turned for the 3D view (repositionThrustUi). */
    thrustRingTurned?: boolean;
    selectActiveShip(): void;
    highlightUnmovedShips(): void;
}

export interface MovementPhaseStrategyConstructor {
    new (coordinateConverter: Window['coordinateConverter']): MovementPhaseStrategy;
    prototype: MovementPhaseStrategy;
}

export function createMovementPhaseStrategy(BasePhaseStrategy: PhaseStrategyConstructor): MovementPhaseStrategyConstructor {

    const MovementPhaseStrategy = function MovementPhaseStrategy(this: MovementPhaseStrategy, coordinateConverter: Window['coordinateConverter']) {
        window.PhaseStrategy.call(this, coordinateConverter);

        this.onZoomCallbacks.push(this.repositionThrustUi.bind(this));
        this.onScrollCallbacks.push(this.repositionThrustUi.bind(this));
        this.shipThrustUIState = null;
    } as unknown as MovementPhaseStrategyConstructor;

    MovementPhaseStrategy.prototype = Object.create(BasePhaseStrategy.prototype);

    MovementPhaseStrategy.prototype.update = function (this: MovementPhaseStrategy, gamedata: GameData) {

        doForcedMovementForActiveShip();
        window.PhaseStrategy.prototype.update.call(this, gamedata);
        this.selectActiveShip();


        if (isMovementReady(gamedata)) {
            gamedata.showCommitButton();
        } else {
            gamedata.hideCommitButton();
        }

        //A poll is what advances the initiative bracket, so this is where the not-moved markers go
        //stale. Before it was called here they were painted once at activate() and then held the
        //whole phase, so a unit kept its ring after its group had been and gone.
        this.refreshNotMovedMarkers();
    };

    MovementPhaseStrategy.prototype.activate = function (this: MovementPhaseStrategy, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager) { // params typed by PhaseStrategy.activate
        this.changeAnimationStrategy(new window.IdleAnimationStrategy(shipIcons, gamedata.turn));


        doForcedMovementForActiveShip();
        window.PhaseStrategy.prototype.activate.call(this, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager);
        this.selectActiveShip();

        let shipName = this.selectedShip ? this.selectedShip.name : "";
        this.setPhaseHeader("MOVEMENT ORDERS", shipName);

        if (isMovementReady(gamedata)) {
            gamedata.showCommitButton();
        } else {
            gamedata.hideCommitButton();
        }


        this.showAppropriateHighlight();
        this.showAppropriateEW();

        this.refreshNotMovedMarkers();

        return this;
    };

    /* THE NOT-MOVED MARKERS: the neutral dotted ring, and the movement-group NUMBER over it.

       Both mark the same set - units whose initiative group has not come up yet this turn
       (SimultaneousMovementRule.isNotYetMovedShip) - so they are painted together and can never
       disagree. The number is the group number the Order of Battle prints down its left edge, so a
       player can read "this one moves in group 5" straight off the map instead of hunting the
       panel for the name.

       ONE BADGE PER HEX, not per ship. A dogpiled hex is drawn as a fan of overlapping icons
       (ShipIconContainer.getHexOffset), and a number per hull in that fan would be unreadable
       exactly where it is most wanted. So the hex shows the LOWEST group standing in it - the next
       one of that pile to move, which is the useful number.

       THE '+' MEANS "AND LATER GROUPS TOO", NOT "AND MORE SHIPS" (user ruling 2026-08-31). Six
       hulls stacked in one hex that ALL move in group 4 read "4", not "4+": the badge answers WHEN
       this hex moves, and for those six the answer is complete. It is only when the pile holds a
       group the number doesn't cover that the badge has to admit it - "4+" means group 4 moves
       next out of here and something later is in here as well. So the '+' marks an unanswered
       question, never a headcount; how many hulls are stacked is what the hex stack picker is for.

       Only UN-MOVED units are considered at all. A hex holding one un-moved group-4 ship and three
       that have already gone reads "4": the badge speaks for the units it is numbering, and an
       already-moved hull is not one of them.

       The badge is hung on the icon of the unit whose group it names, which is also the one drawn
       nearest the hex centre - getHexOffset fans units out in initiative order, so the earliest
       mover is the one with no offset at all. That falls out for free, but it is the reason the
       number sits over the middle of a pile rather than off on its edge. */
    MovementPhaseStrategy.prototype.refreshNotMovedMarkers = function (this: MovementPhaseStrategy) {
        this.shipIconContainer.getArray().forEach(function (icon) {
            icon.setNotMoved(false);
            icon.setIniOrderLabel(null);
        });

        //Belt and braces: this strategy only runs in gamephase 2, but a replay or a mid-phase
        //server flip must never leave a movement marker on the board.
        if (this.gamedata.gamephase !== 2) {
            return;
        }

        let pending = this.gamedata.ships.filter(window.SimultaneousMovementRule.isNotYetMovedShip);

        //Keyed by hex: the lowest group standing there, the icon that carries its badge, and
        //whether any OTHER group is present (which is the only thing that earns a '+').
        let byHex: Record<string, NotMovedHexEntry> = {};

        pending.forEach(function (this: MovementPhaseStrategy, ship: Ship) {
            let icon = this.shipIconContainer.getByShip(ship);
            if (!icon) {
                return;
            }

            icon.setNotMoved(true);

            //Mines, terrain and not-yet-deployed units have no group of their own, so they get the
            //ring (as they always have) but no number, and they do not swell anyone else's '+'.
            let group = window.SimultaneousMovementRule.getMovementGroup(ship);
            if (!group) {
                return;
            }

            let move = icon.getLastMovement();
            if (!move || !move.position) {
                return;
            }

            let key = move.position.q + ',' + move.position.r;
            let entry = byHex[key];

            if (!entry) {
                byHex[key] = { icon: icon, group: group, mixed: false };
            } else if (group < entry.group) {
                //This displaces the badge onto the earlier mover. Whatever it displaced was by
                //definition a later group, so the hex is mixed however it got here.
                byHex[key] = { icon: icon, group: group, mixed: true };
            } else if (group > entry.group) {
                entry.mixed = true;
            }
            //group === entry.group: another hull that moves at the same time as the one already
            //numbered. It changes nothing a player needs from this badge, so it is not recorded.
        }, this);

        Object.keys(byHex).forEach(function (key) {
            let entry = byHex[key] as NotMovedHexEntry; // a key of byHex
            entry.icon.setIniOrderLabel(entry.group + (entry.mixed ? '+' : ''));
        });
    };

    MovementPhaseStrategy.prototype.deactivate = function (this: MovementPhaseStrategy) {
        window.PhaseStrategy.prototype.deactivate.call(this, true);
        this.hideMovementUI();
        this.uiManager.hideShipThrustUI();

        window.gamedata.ships.forEach(function (this: MovementPhaseStrategy, ship: Ship) {
            let icon = this.shipIconContainer.getByShip(ship);
            icon.showSideSprite(false);
            icon.setNotMoved(false);
            icon.setIniOrderLabel(null);
        }, this);

        return this;
    };

    MovementPhaseStrategy.prototype.onShipRightClicked = function (this: MovementPhaseStrategy, ship: Ship) {
        this.shipWindowManager.open(ship);
    };

    MovementPhaseStrategy.prototype.onHexClicked = function (this: MovementPhaseStrategy, payload: BoardPayload) {
        window.PhaseStrategy.prototype.onHexClicked.call(this, payload);
    };

    //Movement runs a sequential active-ship loop, so only a ship active in the current step
    //can be selected - tighter than the base "any ship of mine". Lives here rather than
    //inline in selectShip so programmatic selection (a commit-dialog ship link routed
    //through PhaseStrategy.onScrollToShip) is held to the same rule as a map click.
    MovementPhaseStrategy.prototype.canSelectShip = function (this: MovementPhaseStrategy, ship: Ship) {
        return window.gamedata.getMyActiveShips().includes(ship);
    };

    MovementPhaseStrategy.prototype.selectShip = function (this: MovementPhaseStrategy, ship: Ship, payload: BoardPayload) {
        if (this.canSelectShip(ship)) {
            this.setSelectedShip(ship);
        }

        //ShipTooltipMovementMenu, not the plain base menu: it adds the Jump Out button when this
        //unit is standing in an open vortex it may leave through (JUMP_POINTS_PLAN.md Stage 4).
        let menu = new window.ShipTooltipMovementMenu(this.selectedShip, ship, this.gamedata.turn);
        if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false);
    };

    MovementPhaseStrategy.prototype.setSelectedShip = function (this: MovementPhaseStrategy, ship: Ship) {
        window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
        this.drawMovementUI(this.selectedShip);
    };

    MovementPhaseStrategy.prototype.targetShip = function (this: MovementPhaseStrategy, ship: Ship, payload: BoardPayload) {
        /* An Expert Warrior's Charge waiting for its target (OFFICERS_PLAN.md Stage 28): the enemy unit clicked - or picked from a stacked
           hex - is the one charged. Anything else clicked leaves it waiting. */
        if (this.selectedShip && window.shipManager.movement.chargePickingFor(this.selectedShip)
            && window.shipManager.movement.doCharge(this.selectedShip, ship)) {
            this.onShipMovementChanged({ ship: this.selectedShip }); //redraws the movement UI, the icon in its new state
            return;
        }
        let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn);
        this.showShipTooltip(ship, payload, menu, false);
    };

    MovementPhaseStrategy.prototype.showShipTooltip = function (this: MovementPhaseStrategy, ships, payload, menu, hide, ballisticsMenu) { // params typed by PhaseStrategy.showShipTooltip
        ships = ([] as Ship[]).concat(ships);

        if (this.selectedShip && this.shipThrustUIState) {
            return;
        }

        window.PhaseStrategy.prototype.showShipTooltip.call(this, ships, payload, menu, hide, ballisticsMenu);
    };

    MovementPhaseStrategy.prototype.onAssignThrust = function (this: MovementPhaseStrategy, payload: AssignThrustPayload) {
        if (payload === false) {
            this.uiManager.hideShipThrustUI();
            this.shipThrustUIState = null;
            return;
        }

        let ship = payload.ship;
        let icon = this.shipIconContainer.getByShip(ship);

        this.shipThrustUIState = {
            ship: ship,
            position: window.coordinateConverter.fromGameToViewPort(icon.getPosition()),
            rotation: thrustRingRotation(icon),
            totalRequired: payload.totalRequired,
            remainginRequired: payload.remainginRequired,
            movement: payload.movement
        };
        this.thrustRingTurned = window.webglScene?.view3D === true;

        this.uiManager.showShipThrustUI(this.shipThrustUIState);
    }

    MovementPhaseStrategy.prototype.repositionThrustUi = function (this: MovementPhaseStrategy) {
        if (this.shipThrustUIState === null) {
            return true;
        }

        let icon = this.shipIconContainer.getByShip(this.shipThrustUIState.ship);
        let position = window.coordinateConverter.fromGameToViewPort(icon.getPosition());

        // TS only (3d-renderer): a turn of the 3D camera turns the ship on screen, so the ring turns with it (the
        // panel is drawn again: its labels turn back upright by the same angle). In 2D the ring keeps the facing it
        // opened with, as legacy - once back from 3D, it is set to the ship's facing again.
        const in3D = window.webglScene?.view3D === true;
        if (in3D || this.thrustRingTurned) {
            const rotation = thrustRingRotation(icon);
            this.thrustRingTurned = in3D;
            if (Math.round(rotation) !== Math.round(this.shipThrustUIState.rotation)) {
                this.shipThrustUIState = { ...this.shipThrustUIState, position, rotation };
                this.uiManager.showShipThrustUI(this.shipThrustUIState);
            }
        }

        let container = window.jQuery("#thrustUIContainer").css({ left: position.x + 'px', top: position.y + 'px' })[0];

        //Tells the React panel (shipThrust/ShipThrust.js, THRUST_RELAYOUT_EVENT) that it has moved:
        //on a zoom the thruster ring is resized to hug the ship, and the panel is placed against it.
        //Fired even when the position is unchanged - a ship at the centre of a zoom does not move.
        if (container) container.dispatchEvent(new CustomEvent('fv-thrust-relayout'));

        return true;
    }

    /* The thrust ring's turn (ShipThrust's rotation: minus its CSS rotate() degrees, as the icon's facing is). In 2D the
       ship's facing, as legacy; in 3D where its bow points on screen, which follows the camera's turn and tilt (TS only,
       3d-renderer: the rear thrusters must sit at the ship's rear whichever way the board is seen). */
    function thrustRingRotation(icon: ShipIcon): number {
        const facing = icon.getFacing();
        if (window.webglScene?.view3D !== true) return facing;
        return -screenHeading(window.coordinateConverter, icon.getPosition(), -facing);
    }

    function isMovementReady(gamedata: GameData) {
        return gamedata.getMyActiveShips().every(function (ship: Ship) {
            return window.shipManager.movement.isMovementReady(ship);
        });
    }


    function doForcedMovementForActiveShip() {
        window.gamedata.getMyActiveShips().forEach(function (ship: Ship) {
            window.shipManager.movement.doForcedPivot(ship, true);

            /* EXTENDED_TURNS_PLAN.md §5.4 - an extended turn owed from last turn that can no longer be
               paid is cancelled here, with no pop-up (D5). Idempotent, like doForcedPivot.
               ⚠️ AFTER doForcedPivot (T19): its payability dry run must see the facing a gravitic
               ship's continuing pivot leaves. */
            window.shipManager.movement.doForcedExtendedTurnCancel(ship);

            if (ship.base && (!ship.nonRotating)) {
                window.shipManager.movement.doRotate(ship, true);

                //TODO: Test if this autocommit thing works
                window.gamedata.autoCommitOnMovement(ship);
            }
            //if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) {
                // Mirroring is now handled by onShipMovementChanged in PhaseStrategy.js - DK 04/26
            //}
        });
    }

    MovementPhaseStrategy.prototype.onShipMovementChanged = function (this: MovementPhaseStrategy, payload: ShipPayload) {
        window.PhaseStrategy.prototype.onShipMovementChanged.call(this, payload);
        if (isMovementReady(this.gamedata)) {
            this.gamedata.showCommitButton();
        } else {
            this.gamedata.hideCommitButton();
        }

        this.onClickCallbacks = this.onClickCallbacks.filter(function (callback) {
            return callback();
        });

        this.gamedata.drawIniGUI();

        //MINE_DETECTION_PLAN.md §1.4.2 - a unit that sweeps asks the server about every hex it enters.
        if (window.mineSweep && payload && payload.ship) window.mineSweep.onMovementChanged(payload.ship, this);
    };

    MovementPhaseStrategy.prototype.showAppropriateEW = function (this: MovementPhaseStrategy) {
        this.shipIconContainer.getArray().forEach((icon) => {
            icon.hideEW();
            icon.hideBDEW();
            icon.hideMDEW();
        });

        this.ewIconContainer.hide();
    }


    MovementPhaseStrategy.prototype.showAppropriateHighlight = function (this: MovementPhaseStrategy) {
        window.PhaseStrategy.prototype.showAppropriateHighlight.call(this);
        this.highlightUnmovedShips();
    }

    MovementPhaseStrategy.prototype.selectActiveShip = function (this: MovementPhaseStrategy) {

        let ship = window.gamedata.getMyActiveShips().filter(function (ship: Ship) {
            return !window.shipManager.movement.isMovementReady(ship) && !window.shipManager.isDestroyed(ship);
        }).pop();

        if (!ship) {
            ship = window.gamedata.getMyActiveShips().pop();
        }

        //getMyActiveShips can be empty (e.g. the only active ship is an Uncontrolled HK,
        //which the server drifts and which is excluded there) - don't select a ghost ship.
        if (ship) {
            this.setSelectedShip(ship);
        }
    };

    MovementPhaseStrategy.prototype.highlightUnmovedShips = function (this: MovementPhaseStrategy) {
        window.gamedata.ships
            .filter(window.SimultaneousMovementRule.isActiveMovementShip)
            .filter(function (ship: Ship) {
                return !window.shipManager.movement.isMovementReady(ship) || !window.gamedata.isMyShip(ship);
            })
            .forEach(function (this: MovementPhaseStrategy, ship: Ship) {
                let icon = this.shipIconContainer.getByShip(ship);
                //                icon.showSideSprite(true); //Shows circle, not dotted circle.
                icon.setSelected(true); //This actually sets icon for enemy ships that move during same sim phase - DK 10/24
            }, this);
    }

    return MovementPhaseStrategy;
}
