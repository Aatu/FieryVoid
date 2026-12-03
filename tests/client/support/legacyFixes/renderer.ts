/** Legacy patches for the ts-client-fixes "renderer" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const rendererFixes: LegacyFix[] = [
    {
        file: 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js',
        why: 'HexTargetedWeaponFireAnimation: a null x reaches the "no hex" guard (new hexagon.Offset(null, y) threw)',
        find: `        var endPosition = window.coordinateConverter.fromHexToGame(new hexagon.Offset(fire.fireOrder.x, fire.fireOrder.y));`,
        replace: `        var endPosition = fire.fireOrder.x === null ? null
            : window.coordinateConverter.fromHexToGame(new hexagon.Offset(fire.fireOrder.x, fire.fireOrder.y));`
    }
];
