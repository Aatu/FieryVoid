// Port of client/renderer/icon/FlightIcon.js (published as window.FlightIcon). A fighter flight's
// icon: a ShipIcon whose hull is one small sprite per fighter, laid out in formation.
//
// A constructor function, not a class: it sets its own fields (the fighters, which its create()
// needs) BEFORE calling ShipIcon's constructor, and ShipIcon is a constructor function too. Its
// prototype is `Object.create(ShipIcon.prototype)` with no `constructor` reset, so a flight's
// `constructor` is ShipIcon, as in the legacy code.
//
// createFlightIcon() is the legacy IIFE: it takes ShipIcon from the loader target, because it
// builds its prototype from ShipIcon's while loading. Everywhere else the legacy file names
// ShipIcon at call time, so those uses read window.ShipIcon, as do shipManager, gamedata, the
// sprites and HexagonMath.
import { mathlib } from '../../mathlib';
import type { ThreeObject } from '../../types/three';
import type { ShipIcon, ShipIconConstructor } from './ShipIcon';
import type { Ship } from '../../model/ship';
import type { Fighter as FighterCraft } from '../../model/shipSystem';
import { getFighters } from '../../model/accessors';

import type { WebglSprite } from '../sprite/webglSprite';

/** consumeFighters' copy of a craft (sprite set by create()). */
interface Fighter { id: number; imagePath: string; destroyed: boolean; location: number; sprite?: WebglSprite }

export interface FlightIcon extends ShipIcon {
    fighters: Fighter[];
    fighterSprites: WebglSprite[]; // indexed by a craft's location
    fighterObject: ThreeObject;
    hideDestroyedFighters(): void;
    hideFighters(fightersToHide: Array<{ id: number }>): void; // craft systems
}

export interface FlightIconConstructor {
    new (ship: Ship, scene: ThreeObject): FlightIcon;
    prototype: FlightIcon;
}

export function createFlightIcon(ShipIcon: ShipIconConstructor): FlightIconConstructor {

    const FIGHTER_SPRITE_SIZE = 34;

    const FlightIcon = function FlightIcon(this: FlightIcon, ship: Ship, scene: ThreeObject) {
        this.fighters = consumeFighters.call(this, ship);
        this.fighterSprites = [];
        this.fighterObject = new window.THREE.Object3D();

        (window.ShipIcon as unknown as (this: FlightIcon, ship: Ship, scene: ThreeObject) => void).call(this, ship, scene);
        this.size = FIGHTER_SPRITE_SIZE;
    } as unknown as FlightIconConstructor;

    FlightIcon.prototype = Object.create(ShipIcon.prototype);

    FlightIcon.prototype.consumeShipdata = function (this: FlightIcon, ship: Ship) {
        window.ShipIcon.prototype.consumeShipdata.call(this, ship);
        this.fighters = consumeFighters.call(this, ship);
    };

    FlightIcon.prototype.hideDestroyedFighters = function (this: FlightIcon) {
        this.fighterSprites.forEach(function (sprite) {
            sprite.hide();
        });

        this.fighters.forEach(function (this: FlightIcon, fighter) {
            if (fighter.destroyed) {
                (this.fighterSprites[fighter.location] as WebglSprite).hide(); // one sprite per craft location
            } else {
                (this.fighterSprites[fighter.location] as WebglSprite).show(); // one sprite per craft location
            }
        }, this);
    };

    FlightIcon.prototype.hideFighters = function (this: FlightIcon, fightersToHide: Array<{ id: number }>) {
        this.fighters.forEach(function (this: FlightIcon, fighter) {
            const found = fightersToHide.some(function (fighterToHide) {
                return fighter.id === fighterToHide.id;
            });

            if (!found) {
                (this.fighterSprites[fighter.location] as WebglSprite).show(); // one sprite per craft location
            } else {
                (this.fighterSprites[fighter.location] as WebglSprite).hide(); // one sprite per craft location
            }
        }, this);
    };

    FlightIcon.prototype.setOverlayColorAlpha = function (this: FlightIcon, alpha: number) {
        this.fighterSprites.forEach(function (sprite) {
            sprite.setOverlayColorAlpha(alpha);
        });
    };

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    FlightIcon.prototype.setOpacity = function (opacity: number) {
        //TODO: set opacity
        console.log("TODO: set opacity for fighters");
    };

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    FlightIcon.prototype.getFacing = function (this: FlightIcon, facing?: unknown) {
        const facingActual = this.fighterObject.rotation.z;
        this.shipDirectionOfProwSprite.mesh.rotation.z = facingActual;
        return mathlib.radianToDegree(facingActual);
    };

    FlightIcon.prototype.setFacing = function (this: FlightIcon, facing: number) {
        const facingActual = mathlib.degreeToRadian(facing);
        this.shipDirectionOfProwSprite.mesh.rotation.z = facingActual;
        this.fighterObject.rotation.z = facingActual;//mathlib.degreeToRadian(facing);
    };

    FlightIcon.prototype.create = function (this: FlightIcon, ship: Ship, scene: ThreeObject) {
        const THREE = window.THREE;
        const imagePath = ship.imagePath;
        this.mesh = new THREE.Object3D();
        this.mesh.position.set(500, 0, 0);
        this.mesh.renderDepth = 10;
        const overlayColour = window.gamedata.getShipOverlayColor(ship, this.mine, this.ally, this.terrain);

        this.shipDirectionOfProwSprite = new window.webglSprite('./img/directionOfProw.png', { width: this.size / 1.5, height: this.size / 1.5 }, -2);
        this.mesh.add(this.shipDirectionOfProwSprite.mesh);
        this.shipDirectionOfProwSprite.hide();

        this.shipDirectionOfMovementSprite = new window.webglSprite('./img/directionOfMovement.png', { width: this.size / 1.5, height: this.size / 1.5 }, -2);
        this.mesh.add(this.shipDirectionOfMovementSprite.mesh);
        this.shipDirectionOfMovementSprite.hide();

        this.fighters.forEach(function (this: FlightIcon, fighter) {
            const sprite = new window.webglSprite(imagePath, { width: FIGHTER_SPRITE_SIZE / 2, height: FIGHTER_SPRITE_SIZE / 2 }, 1);
            sprite.setOverlayColor(overlayColour);
            positionFighter(fighter, sprite);
            this.fighterObject.add(sprite.mesh);
            this.fighterSprites.push(sprite);
            fighter.sprite = sprite;
        }, this);

        this.mesh.add(this.fighterObject);

        //29.03.2022: people called for more visible circles - change from the same as ship image to half again as large (original: this.size / 2, new: this.size*0.75 ); unit icon and arrows size left as previously

        this.shipEWSprite = new window.ShipEWSprite({ width: this.size * 0.75, height: this.size * 0.75 }, -1);
        this.mesh.add(this.shipEWSprite.mesh);

        const sideArgs = this.getSideSpriteArgs(ship);

        //teamColor goes to the selection ring as well as the side circle - see the note in ShipIcon.create
        this.ShipSelectedSprite = new window.ShipSelectedSprite({ width: this.size * 0.75, height: this.size * 0.75 }, -2, sideArgs.type, true, sideArgs.teamColor).hide();
        this.mesh.add(this.ShipSelectedSprite.mesh);

        this.ShipSideSprite = new window.ShipSelectedSprite({ width: this.size * 0.75, height: this.size * 0.75 }, -2, sideArgs.type, false, sideArgs.teamColor).hide();
        this.mesh.add(this.ShipSideSprite.mesh);

        this.NotMovedSprite = new window.ShipSelectedSprite({ width: this.size * 0.75, height: this.size * 0.75 }, -2, 'neutral', false).hide();
        this.mesh.add(this.NotMovedSprite.mesh);

        //The movement-group badge, as in ShipIcon.create. Hex-sized rather than icon-sized, which
        //matters most here: a flight's fighters are 17px each, so a badge scaled off them would be
        //illegible at exactly the zoom where flights are hardest to find.
        const badgeSize = window.HexagonMath.getHexHeight() * window.ShipIcon.INI_BADGE_SCALE;
        this.iniOrderSprite = new window.ShipIniOrderSprite({ width: badgeSize, height: badgeSize }, window.ShipIcon.INI_BADGE_Z);
        this.mesh.add(this.iniOrderSprite.mesh);

        scene.add(this.mesh);
    };

    function positionFighter(fighter: Fighter, sprite: WebglSprite): void {
        const position = window.shipManager.getFighterPosition(fighter.location, 0, 1);
        sprite.setPosition(position);
    }

    function consumeFighters(this: FlightIcon, ship: Ship): Fighter[] {
        return getFighters(ship).map(function (fighter: FighterCraft) {
            return {
                id: fighter.id,
                imagePath: fighter.imagePath,
                destroyed: fighter.destroyed,
                location: fighter.location
            };
        });
    }

    return FlightIcon;
}
