/**
 * ts-client-fixes, small game-page panels (batch 44: officer pickers, replayUI, botPanel, moveTooltip, windowevents).
 * One fix: moveTooltip stacked a second #movetooltip when a mouseenter came with no mouseleave before it (the icon hidden
 * under the pointer), and mouseleave then removed only one, leaving the other stuck on screen. As the other fixes.*
 * tests: the TS answers as the UNPATCHED legacy where it worked, as intended where it was wrong, and as the patched
 * legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { flush } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const FILE = 'client/UI/moveTooltip.js';
const KEYS = ['moveTooltipHTML'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => {
    for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
    document.body.innerHTML = '';
    jq.fx.off = false;
});

const page = () => {
    document.body.innerHTML = '<div class="movement-icon" id="roll" data-movement-type="Roll"></div>'
        + '<div class="movement-icon" id="accel" data-movement-type="Accelerate"></div><div id="outside"></div>';
};
const hover = (id: string, type: 'mouseover' | 'mouseout') => (document.getElementById(id) as HTMLElement)
    .dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.getElementById('outside') }));
const tooltips = () => [...document.querySelectorAll('#movetooltip')].map((e) => e.textContent!.trim());

/** Load one side on a fresh page, let its ready handler run, then: enter roll, enter accel (no leave between), leave. */
async function run(load: () => void) {
    jq.fx.off = true;
    page();
    load();
    await flush();
    hover('roll', 'mouseover');
    const first = tooltips();
    hover('accel', 'mouseover');
    const second = tooltips();
    hover('accel', 'mouseout');
    return { first, second, afterLeave: tooltips() };
}

describe('moveTooltip: a mouseenter without a mouseleave', () => {
    it('no longer stacks a second tooltip that mouseleave leaves behind', async () => {
        const raw = await run(() => createLegacyWorld([FILE], { $: jq, jQuery: jq, document }, true));
        const patched = await run(() => createLegacyWorld([FILE], { $: jq, jQuery: jq, document }));
        const ts = await run(() => loadPortedFiles([FILE], window));

        // raw legacy: two tooltips at once, and one is left on screen after the mouse leaves
        expect(raw).toEqual({ first: ['Roll'], second: ['Roll', 'Accelerate'], afterLeave: ['Accelerate'] });
        // as intended: the old one goes when the new one opens, and leaving removes it
        expect(ts).toEqual({ first: ['Roll'], second: ['Accelerate'], afterLeave: [] });
        expect(patched).toEqual(ts);
    });

    it('an ordinary enter / leave is unchanged', async () => {
        const plain = async (load: () => void) => {
            jq.fx.off = true;
            page();
            load();
            await flush();
            hover('roll', 'mouseover');
            const shown = tooltips();
            hover('roll', 'mouseout');
            return { shown, after: tooltips() };
        };
        const raw = await plain(() => createLegacyWorld([FILE], { $: jq, jQuery: jq, document }, true));
        const ts = await plain(() => loadPortedFiles([FILE], window));
        expect(raw).toEqual({ shown: ['Roll'], after: [] });
        expect(ts).toEqual(raw);
    });
});
