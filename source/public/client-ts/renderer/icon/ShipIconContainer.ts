// Port of client/renderer/icon/ShipIconContainer.js (published as window.ShipIconContainer). Owns one
// icon per ship, applies zoom to them, finds icons by hex or proximity, and works out the offset
// that fans out several ships sharing a hex. shipManager, webglScene, ShipIcon and FlightIcon are
// still legacy, read from window at call time.
import { legacyPrototype } from '../../legacyCompat';
import { mathlib } from '../../mathlib';
import type { Point } from '../../types/geometry';
import type { ThreeObject } from '../../types/three';
import type { Ship } from '../../model/ship';
import type { GameData } from '../../types/gamedata';
import type { ShipIcon } from './ShipIcon';
import type { IconMovement } from '../../types/entries';
import { valueAt } from '../../model/accessors';
import type { Offset } from '../../model/hexagon/Offset';
import type { CoordinateConverter } from '../../lib/coordinateConverter';


/* Icons used to be scaled down below zoom 0.5 (scale = 2 * zoom) so a ship held a constant size
   on screen however far you zoomed in. The cost was that it decoupled the ship from the grid: at
   full zoom-in a hull covered about a fifth of the hexes it should, and it dragged everything
   parented to the icon along with it - the weapon/structure arcs, the EW blankets and the
   straight-arc hex highlights all understated their reach at exactly the zoom you'd be using to
   read them carefully.

   Icons now hold their true world size at every zoom, so a hull and its arcs always cover the
   hexes they actually occupy. Set ICON_SCALE_FOLLOWS_ZOOM back to true for the old
   constant-screen-size behaviour. */
const ICON_SCALE_FOLLOWS_ZOOM: boolean = false;

export class ShipIconContainer {
    declare iconsAsObject: Record<string, ShipIcon>;
    declare iconsAsArray: ShipIcon[];
    declare coordinateConverter: CoordinateConverter;
    declare scene: ThreeObject;

    constructor(coordinateConverter: CoordinateConverter, scene: ThreeObject) {
        this.iconsAsObject = {};
        this.iconsAsArray = [];
        this.coordinateConverter = coordinateConverter;
        this.scene = scene;
    }

    consumeGamedata(gamedata: GameData): void {
        setShips.call(this, gamedata.ships);
    }

    getByShip(ship: Ship): ShipIcon {
        return valueAt(this.iconsAsObject, ship.id); // TYPE-ODDITY: undefined for a ship without an icon
    }

    getById(id: unknown): ShipIcon {
        return valueAt(this.iconsAsObject, id as string);
    }

    onEvent(name: string, payload: unknown): void {
        const target = (this as unknown as Record<string, unknown>)['on' + name];
        if (target && typeof target === 'function') {
            target.call(this, payload);
        }
    }

    onZoomEvent(payload: { zoom: number }): void {
        const zoom = payload.zoom;
        this.iconsAsArray.forEach(function (this: ShipIconContainer, icon) {
            applyZoomToIcon.call(this, icon, zoom);
        }, this);
    }

    getArray(): ShipIcon[] {
        return this.iconsAsArray;
    }

    hasIcon(shipId: unknown): boolean {
        return Boolean(this.iconsAsObject[shipId as string]);
    }

    getIconById(shipId: unknown): ShipIcon {
        return this.getById(shipId);
    }

    getIconsInProximity(payload: { hex: Offset; game: Point }): ShipIcon[] {
        const hexHeight = this.coordinateConverter.getHexHeightViewport();
        const distance = hexHeight / 10;

        let icons: ShipIcon[] = [];

        if (distance < 30) {

            icons = this.getIconsInSameHex(payload.hex);
        } else {
            let closest: ShipIcon | null = null;
            let closestDistance: number | null = null;

            this.iconsAsArray.forEach(function (shipIcon) {
                const currentDistance = mathlib.distance(shipIcon.getPosition(), payload.game);

                if (currentDistance < 10 && (!closest || currentDistance < (closestDistance as number))) {
                    closest = shipIcon;
                    closestDistance = currentDistance;
                }
            }, this);

            if (closest) icons.push(closest);
        }

        return icons;
    }

    getIconsInSameHex(hex: Offset): ShipIcon[] {
        return this.iconsAsArray.filter(function (this: ShipIconContainer, shipIcon) {
            return this.coordinateConverter.fromGameToHex(shipIcon.getPosition()).equals(hex);
        }, this);
    }

    getFinalMovementInSameHex(hex: Offset): ShipIcon[] {
        return this.iconsAsArray.filter(function (shipIcon) {
            return !window.shipManager.isDestroyed(shipIcon.ship) && shipIcon.getLastMovement().position.equals(hex);
        }, this);
    }

    positionAndFaceAllIcons(): void {
        this.getArray().forEach(function (this: ShipIconContainer, icon) {
            icon.positionAndFaceIcon(this.getHexOffset(icon));
        }, this);
    }

    positionAndFaceShip(ship: Ship): void {
        const icon = this.getByShip(ship);
        icon.positionAndFaceIcon(this.getHexOffset(icon));
    }

    setAllSelected(selected: boolean): void {
        this.getArray().forEach(function (icon) {
            icon.setSelected(selected);
        }, this);
    }

    getHexOffset(icon: ShipIcon): Point | null {
        const shipManager = window.shipManager;
        const lastMove = icon.getLastMovement();
        const hex = lastMove.position;

        // Attached boarder shares its host's hex AND movement history; the
        // motion-direction stacking below would always put it behind the host
        // regardless of which side it's actually gripping. Offset it on the
        // side it attached to instead. The boarder's facing already points at
        // the host's center (host_facing + attachOffset), so the opposite
        // direction is "outward from the host" — where the boarder sits.
        const ship = icon.ship;
        if (ship && ship.attached && Object.keys(ship.attached).length > 0) {
            const hostId = Object.keys(ship.attached)[0]!;
            if (ship.attached[hostId] !== undefined && !ship.detached) {
                const outward = mathlib.addToDirection(shipManager.getShipHeadingAngle(ship), 180);
                return mathlib.getPointInDirection(20, outward, 0, 0);
            }
        }

        const iconsInHex = this.getFinalMovementInSameHex(hex).filter(function (otherIcon) {
            return shipManager.hasBetterInitive(icon.ship, otherIcon.ship);
        });

        if (!icon.getMovementBefore(lastMove)) {
            return null;
        }

        const previousHex = (icon.getMovementBefore(lastMove) as IconMovement).position; // checked non-null above

        // (The legacy code had a commented-out filter here keeping only icons that came from the
        // same previous hex - so every better-initiative icon in the hex counts. See the plan.)
        const iconsFromSameHex = iconsInHex;

        let steps = 0;

        steps += iconsFromSameHex.length;

        if (steps === 0) {
            return null;
        }

        /*if offset is too large, unit is displayed on adjacent hex! I am limiting maximum offset, if dogpile is sufficiently large so be it*/
        const stepSize = 6; //original step: always 7
        let currStep = 0;
        let totalOffset = 0;
        for (let i = 1; i <= steps; i++) {
            currStep = stepSize - i;
            currStep = Math.max(currStep, 2);//do add SOME offset!
            //this way the more units are present, the worse stacking becomes!)
            totalOffset += currStep;
        }

        totalOffset = Math.min(totalOffset, 35);//don't go too far!

        const angle = mathlib.getCompassHeadingOfPoint(hex, previousHex);
        return mathlib.getPointInDirection(totalOffset, angle, 0, 0);
    }
}

legacyPrototype(ShipIconContainer, [
    'consumeGamedata', 'getByShip', 'getById', 'onEvent', 'onZoomEvent', 'getArray', 'hasIcon', 'getIconById',
    'getIconsInProximity', 'getIconsInSameHex', 'getFinalMovementInSameHex', 'positionAndFaceAllIcons',
    'positionAndFaceShip', 'setAllSelected', 'getHexOffset'
]);

function setShips(this: ShipIconContainer, ships: Ship[]): void {
    ships.forEach(function (this: ShipIconContainer, ship: Ship) {
        if (!this.hasIcon(ship.id)) {
            const icon = createIcon(ship, this.scene);
            this.iconsAsObject[ship.id] = icon;
            // New icons are born with the default zoom uniforms (overlayAlpha 0,
            // scale 1). The zoom-derived overlay tint / small-zoom scale are only
            // ever applied by onZoomEvent, which fires on zoom *changes* — so a
            // ship spawned mid-game (Shadow Fighter Bomb, spawned captor mines,
            // etc.) shows no overlay colour until the next zoom. Apply the current
            // zoom to the fresh icon immediately so it matches the others.
            applyZoomToIcon.call(this, icon, getCurrentZoom());
        } else {
            (this.iconsAsObject[ship.id] as ShipIcon).consumeShipdata(ship); // hasIcon checked it
        }
    }, this);

    buildShipArray.call(this);
}

function getCurrentZoom(): number {
    return (window.webglScene && typeof window.webglScene.zoom === 'number')
        ? window.webglScene.zoom
        : 1;
}

/** Zoomed out, a ship turns into its side's colour: from none at zoom 2 to all of it at 3. */
export const OVERLAY_ZOOM_START = 2;
export const OVERLAY_ZOOM_END = 3;
/**
 * TS only (3d-renderer): fighters are small, so a flight turns at this share of a ship's zooms (0.5:
 * from 1 to 1.5), in 2D and 3D alike (a fighter's model takes its sprite's value, modelOverlay.ts).
 */
export const FIGHTER_OVERLAY_ZOOM_SHARE = 0.5;

/** How far an icon has turned into its side's colour at a zoom (0..1); flight: a fighter flight. */
export function overlayAlphaAt(zoom: number, flight: boolean): number {
    const share = flight ? FIGHTER_OVERLAY_ZOOM_SHARE : 1;
    const start = OVERLAY_ZOOM_START * share;
    const end = OVERLAY_ZOOM_END * share;
    return Math.min(1, Math.max(0, (zoom - start) / (end - start)));
}

// Single source of truth for the per-zoom icon uniforms, shared by onZoomEvent
// (all icons) and setShips (a single freshly-created icon).
function applyZoomToIcon(this: ShipIconContainer, icon: ShipIcon, zoom: number): void {
    // Set unconditionally. The old code only assigned inside the zoom <= 0.5 branch and never
    // restored it, so a deep zoom-in left icons shrunk at every zoom after it - it only looked
    // right because the zoom animation steps through the 0.5 boundary on the way back out and
    // happened to leave the scale near 1.
    const scale = (ICON_SCALE_FOLLOWS_ZOOM && zoom <= 0.5) ? 2 * zoom : 1;
    icon.setScale(scale, scale);

    icon.setOverlayColorAlpha(overlayAlphaAt(zoom, Boolean(icon.ship?.flight)));

    //The movement-group badge runs the OPPOSITE way to everything else here: it grows and
    //strengthens as the board is zoomed out, over the same 2 -> 3 range the coloured ship
    //overlays fade in above. See ShipIniOrderSprite.setZoom.
    icon.setIniOrderZoom(zoom);
}

function buildShipArray(this: ShipIconContainer): void {
    this.iconsAsArray = Object.keys(this.iconsAsObject).map(function (this: ShipIconContainer, key: string) {
        return this.iconsAsObject[key] as ShipIcon; // a key of the same object
    }, this);
}

function createIcon(ship: Ship, scene: ThreeObject): ShipIcon {
    if (ship.flight) {
        //TODO: not the best place to create SCS
        return new window.FlightIcon(ship, scene);
    } else {
        return new window.ShipIcon(ship, scene);
    }
}
