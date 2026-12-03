/** Legacy patches for the ts-client-fixes "hitChance" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const hitChanceFixes: LegacyFix[] = [
    {
        file: 'client/weaponManager.js',
        why: 'calculateHitChange: distance is a number, not a toFixed string (Antimatter concatenated `distance + 3*crits`)',
        after: 'calculateHitChange: function calculateHitChange(shooter, target, weapon, calledid, fireOrder) {',
        find: `            distance = sPosLaunch.distanceTo(sPosTarget).toFixed(2);
        } else {
            defence = weaponManager.getShipDefenceValue(shooter, target);
            distance = mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);`,
        replace: `            distance = Number(sPosLaunch.distanceTo(sPosTarget).toFixed(2));
        } else {
            defence = weaponManager.getShipDefenceValue(shooter, target);
            distance = Number(mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2));`
    }
];
