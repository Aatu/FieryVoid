/** Legacy patches for the ts-client-fixes "misc" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const miscFixes: LegacyFix[] = [
    {
        file: 'client/combatLog.js',
        why: 'logFireOrders: remember each live weapon\'s mode before switching it to an order\'s mode, and a helper that puts them back',
        find: `        for (var a in orders) {
`,
        replace: `        var modesBeforeWeapons = [];
        var modesBeforeValues = [];
        var restoreModes = function () {
            for (var r = 0; r < modesBeforeWeapons.length; r++) {
                var w = modesBeforeWeapons[r];
                var guard = w.firingModes ? Object.keys(w.firingModes).length : 1;
                while (modesBeforeValues[r] != w.firingMode && guard-- > 0) w.changeFiringMode();
            }
        };
        for (var a in orders) {
`
    },
    {
        file: 'client/combatLog.js',
        why: 'logFireOrders: remember the mode the weapon was in',
        find: `            if (!weapon) continue;
            var modeIteration = fire.firingMode;`,
        replace: `            if (!weapon) continue;
            if (modesBeforeWeapons.indexOf(weapon) === -1) { modesBeforeWeapons.push(weapon); modesBeforeValues.push(weapon.firingMode); }
            var modeIteration = fire.firingMode;`
    },
    {
        file: 'client/combatLog.js',
        why: 'logFireOrders: put the modes back on the TerrainCrash early return',
        find: `fire.damageclass === "TerrainCrash") {
            return null;`,
        replace: `fire.damageclass === "TerrainCrash") {
            restoreModes();
            return null;`
    },
    {
        file: 'client/combatLog.js',
        why: 'logFireOrders: put the modes back once the header is written (printing a past turn left the live weapon in that turn\'s mode)',
        find: `        //  html += damagehtml;`,
        replace: `        restoreModes();
        //  html += damagehtml;`
    },
];
