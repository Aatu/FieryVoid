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
    },
    {
        file: 'client/weaponManager.js',
        why: 'computeFireControl wrote fireControl[1] = -4 into a mine-capable weapon; the server keeps fire control and takes -20% at a Mine (defensive.php)',
        find: `        if (target.mine && weapon.canShootMines) weapon.fireControl[1] = -4; //preserved as-is from old code; mutates next-call FC
`,
        replace: ``
    },
    {
        file: 'client/weaponManager.js',
        why: 'calculateHitChange: -20% after rounding for a mine-capable weapon at a Mine, as InterceptorMkI/GuardianArray::calculateHitBase',
        after: 'calculateHitChange: function calculateHitChange(shooter, target, weapon, calledid, fireOrder) {',
        find: `        var hitChance = weaponManager.goalToPercent(goal);
`,
        replace: `        var minePenalty = (target.mine && weapon.canShootMines) ? 20 : 0;
        var hitChance = weaponManager.goalToPercent(goal) - minePenalty;
`
    },
    {
        file: 'client/weaponManager.js',
        why: 'calculateHitChange: the mine row in the breakdown, and the invariant check allowing for it',
        after: 'calculateHitChange: function calculateHitChange(shooter, target, weapon, calledid, fireOrder) {',
        find: `        var sumCheck = modifiers.reduce(function (s, m) { return s + m.value; }, 0);
        if (weaponManager.goalToPercent(sumCheck) !== hitChance) {`,
        replace: `        var sumCheck = modifiers.reduce(function (s, m) { return s + m.value; }, 0);
        pushIfNonZero('mineTarget',       'Defensive Weapon vs Mine', -minePenalty / 5);
        if (weaponManager.goalToPercent(sumCheck) - minePenalty !== hitChance) {`
    }
];
