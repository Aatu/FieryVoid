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
    },
    {
        file: 'client/UI/botPanel.js',
        why: 'botPanel.applyStoredHeight: a stored height was accepted up to innerHeight, 90px above the grip\'s drag clamp',
        find: `h > Math.max(120, window.innerHeight)) return;`,
        replace: `h > Math.max(120, window.innerHeight - 90)) return;`
    }
];
