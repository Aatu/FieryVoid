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
];
