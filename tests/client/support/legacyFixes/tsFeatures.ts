/**
 * Legacy patches for TS-only features (see ../legacyFixes.ts for the format): behaviour the TS client changed on
 * purpose after the legacy client was frozen (replay, jump vortex, 3D view, combat log). Not bug fixes: the legacy
 * client is retired, these only let the comparison tests keep comparing everything else.
 */
import type { LegacyFix } from '../legacyFixes';

export const tsFeaturesFixes: LegacyFix[] = [
    {
        file: 'client/combatLog.js',
        why: 'TS feature (ffcf92f03): a ship\'s jump to hyperspace is headed HYPERSPACE: in the leaving yellow, as the other hyperspace lines',
        find: `            if (jumped) {
                html += '<span class="shiplink"`,
        replace: `            if (jumped) {
                html += '<span class="logheader hyperspace leaving">HYPERSPACE: </span>' + '<span class="shiplink"`,
        count: 2
    },
    {
        file: 'client/ships.js',
        why: 'TS feature (b6af13cf5): in the replay, a removed jump vortex is hidden from its removedTurn on',
        find: `        if (gamedata.replay) {
            //Hangar Ops: a launch (or escape) resolves`,
        replace: `        if (gamedata.replay) {
            if (ship.removed && ship.removedTurn != null && gamedata.turn >= ship.removedTurn
                && shipManager.movement.isAnyJumpVortex(ship)) return true;
            //Hangar Ops: a launch (or escape) resolves`
    },
    {
        file: 'client/renderer/icon/ShipIcon.js',
        why: 'TS feature (1098a8ce3): a facing arrow is set visible unless a cinematic replay shows (the comparisons run none: visible)',
        find: `            this.facingArrowSprite.setOpacity(ShipIcon.FACING_ARROW_OPACITY);
            this.mesh.add(this.facingArrowSprite.mesh);`,
        replace: `            this.facingArrowSprite.setOpacity(ShipIcon.FACING_ARROW_OPACITY);
            this.facingArrowSprite.mesh.visible = true;
            this.mesh.add(this.facingArrowSprite.mesh);`
    },
    {
        file: 'client/renderer/animationStrategy/animation/effects/LaserEffect.js',
        why: 'TS feature (c089ba236): a laser\'s end glow is set visible unless a 3D miss (the comparisons run 2D: visible)',
        find: `        this.endCaps.forEach(cap => {
            cap.position.x = startAndEnd.end.x;`,
        replace: `        this.endCaps.forEach(cap => {
            cap.visible = true;
            cap.position.x = startAndEnd.end.x;`
    }
];
