/** Legacy patches for the ts-client-fixes "fleet list and pickers" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const fleetPickersFixes: LegacyFix[] = [
    {
        file: 'client/UI/vortexFacing.js',
        why: 'vortexFacing: the double-event window is kept per button (lastActionKey)',
        find: `    lastActionTime: 0,
`,
        replace: `    lastActionTime: 0,
    lastActionKey: null,
`
    },
    {
        file: 'client/UI/vortexFacing.js',
        why: 'vortexFacing: swallowDoubleEvent only swallows a second action on the SAME button inside 350ms',
        find: `    swallowDoubleEvent: function swallowDoubleEvent() {
        var now = new Date().getTime();
        if (now - UI.vortexFacing.lastActionTime < 350) return true;
        UI.vortexFacing.lastActionTime = now;
        return false;
    },`,
        replace: `    swallowDoubleEvent: function swallowDoubleEvent(key) {
        var now = new Date().getTime();
        if (key === UI.vortexFacing.lastActionKey && now - UI.vortexFacing.lastActionTime < 350) return true;
        UI.vortexFacing.lastActionTime = now;
        UI.vortexFacing.lastActionKey = key;
        return false;
    },`
    },
    {
        file: 'client/UI/vortexFacing.js',
        why: 'vortexFacing: turn left passes its key',
        find: `if (UI.vortexFacing.swallowDoubleEvent()) return;
        UI.vortexFacing.turn(-1);`,
        replace: `if (UI.vortexFacing.swallowDoubleEvent("left")) return;
        UI.vortexFacing.turn(-1);`
    },
    {
        file: 'client/UI/vortexFacing.js',
        why: 'vortexFacing: turn right passes its key',
        find: `if (UI.vortexFacing.swallowDoubleEvent()) return;
        UI.vortexFacing.turn(1);`,
        replace: `if (UI.vortexFacing.swallowDoubleEvent("right")) return;
        UI.vortexFacing.turn(1);`
    },
    {
        file: 'client/UI/vortexFacing.js',
        why: 'vortexFacing: Ok passes its key',
        find: `if (UI.vortexFacing.swallowDoubleEvent()) return;
        UI.vortexFacing.confirm();`,
        replace: `if (UI.vortexFacing.swallowDoubleEvent("confirm")) return;
        UI.vortexFacing.confirm();`
    },
    {
        file: 'client/UI/fleetList.js',
        why: 'fleetList mine rows (user ruling): a group\'s current value keeps its own damaged/total ratio, not the first mine\'s combatValue',
        find: `            var finalGroupCurrValue = Math.round(finalGroupBaseValue * (firstMine.combatValue !== undefined ? firstMine.combatValue : 100) / 100);`,
        replace: `            var finalGroupCurrValue = (combinedBaseValue > 0) ? Math.round(finalGroupBaseValue * combinedCurrValue / combinedBaseValue) : 0;`
    },
    {
        file: 'client/UI/fleetList.js',
        why: 'fleetList mine rows: sort on the premium-inclusive value the header adds up',
        find: `            fleetlistline.attr("data-sort-value", combinedCurrValue);`,
        replace: `            fleetlistline.attr("data-sort-value", finalGroupCurrValue);`
    },
    {
        file: 'client/UI/fleetList.js',
        why: 'fleetList mine rows: show the premium-inclusive price the lobby charges, so rows sum to the header',
        find: `"<span class='value'>" + combinedCurrValue + '/' + combinedBaseValue + "CP</span>" +`,
        replace: `"<span class='value'>" + finalGroupCurrValue + '/' + finalGroupBaseValue + "CP</span>" +`
    },
];
