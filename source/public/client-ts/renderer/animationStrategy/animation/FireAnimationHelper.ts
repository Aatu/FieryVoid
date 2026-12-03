// Port of client/renderer/animationStrategy/animation/FireAnimationHelper.js (published as
// window.FireAnimationHelper). Where a ship is when it fires, during a replay.
import { coordinateConverter } from '../../../lib/coordinateConverter';
import type { Point } from '../../../types/geometry';
import type { ShipSystem, Weapon } from '../../../model/shipSystem';
import type { ShipIcon } from '../../icon/ShipIcon';
import { lastOf } from '../../../model/accessors';
import type { MovementAnimations } from './Animation';
import type { FireOrder } from '../../../types/entries';

export const FireAnimationHelper = {

    /* Where a hex-targeted shot starts - the hex the ship is ACTUALLY in when it fires, forced moves included
       (the movement animation alone stops where the ship's own movement ended):
       - ballistic: its launch hex - launched in Initial Orders, before any of the turn's movement;
       - Pre-Firing: where Movement left it, then a Gravity Well's pull - every pull plays before any Pre-Firing
         (ReplayAnimationStrategy Pass 0, GRAVITY_WELL_PLAN.md);
       - Firing: after every forced move of the turn (Pre-Firing shifts and pulls alike), the rule
         AllWeaponFireAgainstShipAnimation, ShipDestroyedAnimation and ShipJumpAnimation use. */
    getShipPositionForFiring: function getShipPositionForFiring(icon: ShipIcon, time: number, movementAnimations: MovementAnimations, weapon: Weapon, turn: number, fireOrder?: FireOrder): Point {
        if (weapon.ballistic) {
            return coordinateConverter.fromHexToGame(icon.getFirstMovementOnTurn(turn).position);
        }

        const forcedMoves = icon.preFireMovements || [];

        if (weapon.preFires || (fireOrder && fireOrder.type === 'prefiring')) {
            const pulls = forcedMoves.filter(function (move) { return move.type === 'gravity'; });
            if (pulls.length > 0) {
                return coordinateConverter.fromHexToGame(lastOf(pulls).position);
            }
            return coordinateConverter.fromHexToGame(icon.getEndMovementOnTurn(turn).position);
        }

        return getLastForcedMovePosition(icon) ?? FireAnimationHelper.getShipPositionAtTime(icon, time, movementAnimations);
    },

    getShipPositionAtTime: function getShipPositionAtTime(icon: ShipIcon, time: number, movementAnimations: MovementAnimations): Point {

        const animation = movementAnimations[icon.shipId];

        // Guard: a mine (or any unit) that was skipped during animateMovement
        // (e.g. an undetected stealth unit that fires) will have no animation entry.
        // Fall back to the icon's last known position so the replay doesn't crash.
        if (!animation) {
            const lastMove = icon.getLastMovement();
            return coordinateConverter.fromHexToGame(lastMove.position);
        }

        const data = animation.getPositionAndFacingAtTime(time);
        return data.position;
    }

};

/* Where the turn's forced moves (Pre-Firing shifts, Gravity Well pulls) left the ship, or null if it had none. The
   movement animation alone stops where the ship's own movement ended, so anything that happens after those moves
   (Firing-phase shots, destructions, jumps) asks this first. */
export function getLastForcedMovePosition(icon: ShipIcon): Point | null {
    if (icon.preFireMovements && icon.preFireMovements.length > 0) {
        return coordinateConverter.fromHexToGame(lastOf(icon.preFireMovements).position);
    }
    return null;
}

/* Where a ship is once all firing is over - where its destruction or its jump plays: after any forced move,
   otherwise where its movement animation has it (window.FireAnimationHelper, as the callers always read it).
   Without the forced moves a unit dragged into a Gravity Well exploded one hex short of it, and a dragged
   Jupiter opened its vortex 3 hexes short (game 4550). */
export function getShipPositionAfterFiring(icon: ShipIcon, time: number, movementAnimations: MovementAnimations): Point {
    return getLastForcedMovePosition(icon) ?? window.FireAnimationHelper.getShipPositionAtTime(icon, time, movementAnimations);
}
