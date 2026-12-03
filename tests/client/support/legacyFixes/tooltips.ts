/** Legacy patches for the ts-client-fixes "ship tooltips" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const tooltipsFixes: LegacyFix[] = [
    {
        file: 'client/UI/shipTooltipFireMenu.js',
        why: 'custom combat category cap (dock and recover): a queued dock order with count 0 cost a whole flight; the server refuses it (HangarOps::canShipReceive "invalid count"), so it costs nothing',
        find: `used += parseInt(o.count || f.flightSize || 1, 10);`,
        replace: `used += parseInt(o.count || 0, 10);`,
        count: 2
    },
    {
        file: 'client/UI/shipTooltipFireMenu.js',
        why: 'findEligibleFlightsForDocking (Recover): a flight beyond its thrust is offered for a Redline Pilot\'s landing, as findEligibleCarriersForDock and the server (HangarOps::canApproachCarrier); the entry carries redlineExcess',
        find: `        if (Math.abs(parseInt(fMove.speed, 10) - cSpeed) > thrust) continue;`,
        replace: `        var redlineExcess = Math.max(0, Math.abs(parseInt(fMove.speed, 10) - cSpeed) - thrust);
        if (redlineExcess > 0 && !(window.officers && officers.mayRedlineLand(flight))) continue;`
    },
    {
        file: 'client/UI/shipTooltipFireMenu.js',
        why: 'findEligibleFlightsForDocking: the entry carries redlineExcess (see above)',
        find: `        out.push({ flight: flight, hangars: hangars, combinedFit: hangars.combinedFit });`,
        replace: `        out.push({ flight: flight, hangars: hangars, combinedFit: hangars.combinedFit, redlineExcess: redlineExcess });`
    },
    {
        file: 'client/UI/confirm.js',
        why: 'hangarRecover: a Redline Pilot\'s landing spells out its crash risk under the flight\'s row, as the per-flight Dock dialog does',
        after: 'hangarRecover: function hangarRecover(carrier)',
        find: `            container.append(row);
            rowData.push(row);
        });`,
        replace: `            container.append(row);
            rowData.push(row);
            var excess = parseInt(entry.redlineExcess, 10) || 0;
            if (excess > 0) {
                $('<div class="multi-value-row" style="font-style:italic;padding-bottom:4px;color:#ffb070;"><span>Redline landing of ' + flight.name + ' on ' + carrier.name + ': ' + excess
                    + ' beyond the flight\\'s thrust - a d20 of 1-' + Math.min(excess, 20) + ' crashes the Redline Pilot\\'s fighter into it, and the rest break off.</span></div>')
                    .appendTo(container);
            }
        });`
    }
];
