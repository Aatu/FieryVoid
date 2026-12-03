/** Legacy patches for the ts-client-fixes "docViewer, scenarioCard, savedFleets" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

const INIT_CALL = `    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
`;

export const docsFixes: LegacyFix[] = [
    {
        file: 'client/UI/docViewer.js',
        why: 'docViewer: init() is called after the ICON_*/EMBLEM lines (run at once in PAGE MODE, build() read them undefined) - 1/2: the early call goes',
        find: INIT_CALL,
        replace: ''
    },
    {
        file: 'client/UI/docViewer.js',
        why: 'docViewer: init() is called after the ICON_*/EMBLEM lines - 2/2: the call, after EMBLEM',
        find: `<circle cx="16" cy="16" r="2.1" fill="currentColor"/></svg>';
`,
        replace: `<circle cx="16" cy="16" r="2.1" fill="currentColor"/></svg>';

${INIT_CALL}`
    },
    {
        file: 'client/UI/docViewer.js',
        why: 'docViewer onClick: the load error\'s "Open it as a page" button (a.fvd-btn) is left to the browser, not retried in the window',
        find: `        if ((el = t.closest(".fvd-content a[href]"))) {`,
        replace: `        if ((el = t.closest(".fvd-content a[href]")) && !el.classList.contains("fvd-btn")) {`
    }
];
