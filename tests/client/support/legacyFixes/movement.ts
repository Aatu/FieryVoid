/** Legacy patches for the ts-client-fixes "movement" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const movementFixes: LegacyFix[] = [
    {
        file: 'client/movement.js',
        why: 'doNormalTurn: an OSAT turn (no thrust) wrote assignedThrust[0] = undefined, and getRemainingEngineThrust became NaN',
        find: `        if (ship.flight || ship.osat) {\n            commit = true;\n            assignedThrust[0] = requiredThrust[0];`,
        replace: `        if (ship.flight || ship.osat) {\n            commit = true;\n            if (ship.flight) assignedThrust[0] = requiredThrust[0];`
    },
];
