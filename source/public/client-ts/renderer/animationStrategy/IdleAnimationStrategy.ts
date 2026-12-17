// Port of client/renderer/animationStrategy/IdleAnimationStrategy.js (published as
// window.IdleAnimationStrategy). The strategy outside replays: every update puts each icon where
// its ship is, hides the destroyed, stealthed and undeployed, and shows lost sections.
//
// A class (it calls its parent first). Its legacy prototype is `Object.create(AnimationStrategy.
// prototype)` with no constructor reset, so an instance's `constructor` is AnimationStrategy.
// shipManager, ShipIcon and FlightIcon are read from window at call time.
import { noteRoll } from '../modelRoll';
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import { AnimationStrategy } from './AnimationStrategy';
import type { Ship } from '../../model/ship';
import type { ShipIconContainer } from '../icon/ShipIconContainer';
import type { GameData } from '../../types/gamedata';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export class IdleAnimationStrategy extends AnimationStrategy {
    constructor(shipIcons?: ShipIconContainer, turn?: number) {
        super(shipIcons, turn);
    }

    override update(gamedata: GameData): this {
        AnimationStrategy.prototype.update.call(this, gamedata);
        this.positionAndFaceAllIcons();

        this.shipIconContainer.getArray().forEach(function (this: IdleAnimationStrategy, icon) {
            const shipManager = window.shipManager;
            const ship = icon.ship;

            const turnDestroyed = shipManager.getTurnDestroyed(ship);
            const destroyed = shipManager.isDestroyed(ship);

            if (turnDestroyed !== null && turnDestroyed < this.turn) {
                icon.hide();
            } else if (turnDestroyed === null && destroyed) {
                icon.hide();
            } else if (shipManager.shouldBeHidden(ship)) { //Stealth or not deployed yet or died to Terrain collisions.
                icon.hide();
            } else {
                icon.show();
            }

            if (icon instanceof window.FlightIcon) {
                icon.hideDestroyedFighters();
            } else {
                icon.setLostSections(window.ShipIcon.getLostSections(ship)); //torn-off sections on the hull art
                noteRoll(icon, null); //the 3D model rolled as the game has it, not as a replay left it (modelRoll.ts)
            }
        }, this);
        return this;
    }

    override shipMovementChanged(ship: Ship): void {
        this.shipIconContainer.positionAndFaceShip(ship);
    }

    override deactivate(): this {

        if (this.shipIconContainer) {
            this.shipIconContainer.getArray().forEach(function (icon) {
                icon.show();
            }, this);
        }

        return AnimationStrategy.prototype.deactivate.call(this) as this;
    }
}

legacyPrototype(IdleAnimationStrategy, ['update', 'shipMovementChanged', 'deactivate']);
inheritLegacyConstructor(IdleAnimationStrategy);
