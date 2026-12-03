/** Legacy patches for the ts-client-fixes "ship tooltips" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const tooltipsFixes: LegacyFix[] = [
    {
        file: 'client/UI/shipTooltipFireMenu.js',
        why: 'custom combat category cap (dock and recover): a queued dock order with count 0 cost a whole flight; the server refuses it (HangarOps::canShipReceive "invalid count"), so it costs nothing',
        find: `used += parseInt(o.count || f.flightSize || 1, 10);`,
        replace: `used += parseInt(o.count || 0, 10);`,
        count: 2
    }
];
