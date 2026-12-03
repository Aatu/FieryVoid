/** Legacy patches for the ts-client-fixes "officer pickers, replay, bot panel, move tooltip, windowevents" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const panelsFixes: LegacyFix[] = [
    {
        file: 'client/UI/moveTooltip.js',
        why: 'moveTooltip: a second mouseenter without a mouseleave stacked a second #movetooltip (mouseleave removed one)',
        find: `            var tooltip = jQuery(moveTooltipHTML);
`,
        replace: `            jQuery("#movetooltip").remove();
            var tooltip = jQuery(moveTooltipHTML);
`
    }
];
