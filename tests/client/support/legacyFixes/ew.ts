/** Legacy patches for the ts-client-fixes "ew" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const ewFixes: LegacyFix[] = [
    {
        file: 'client/weaponManager.js',
        why: 'computeShotModifiers: getDetectMEW already includes minesweeperbonus; the server adds it once (weapon.php calculateHitBase)',
        find: `            var mineBonusActual = Math.max(0, (mdew + shooter.minesweeperbonus) - distance - target.signature);`,
        replace: `            var mineBonusActual = Math.max(0, mdew - distance - target.signature);`
    },
    {
        file: 'client/ew.js',
        why: 'getNumOfOffensiveTargets: JAM rows are offensive targets for DIST, as the server\'s getOEWTargetNum',
        find: `            if ((entry.type == "OEW") || (entry.type == "CCEW" && entry.amount > 0)) amount++;`,
        replace: `            if ((entry.type == "OEW") || (entry.type == "JAM") || (entry.type == "CCEW" && entry.amount > 0)) amount++;`
    },
    {
        file: 'client/ew.js',
        why: 'getDistruptionEW: 0 with no offensive target, as the server\'s EW::getDistruptionEW',
        find: `        var num = ew.getNumOfOffensiveTargets(ship);
        if (num > 0) return amount / num;

        return amount;`,
        replace: `        var num = ew.getNumOfOffensiveTargets(ship);
        if (num > 0) return amount / num;

        return 0;`
    },
];
