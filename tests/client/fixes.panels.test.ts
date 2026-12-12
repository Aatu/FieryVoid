/**
 * ts-client-fixes, small game-page panels (batch 44: officer pickers, replayUI, botPanel, moveTooltip, windowevents).
 * One fix: moveTooltip stacked a second #movetooltip when a mouseenter came with no mouseleave before it (the icon hidden
 * under the pointer), and mouseleave then removed only one, leaving the other stuck on screen. Every TS answer here is
 * written out (as intended, or as the UNPATCHED legacy answered where it worked), so nothing needs a recording.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/legacyWorld';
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
        const ts = await run(() => loadPortedFiles([FILE], window));

        // raw legacy: two tooltips at once, and one is left on screen after the mouse leaves. As intended: the old one goes when the new one opens, and leaving removes it
        expect(ts).toEqual({ first: ['Roll'], second: ['Accelerate'], afterLeave: [] });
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
        const ts = await plain(() => loadPortedFiles([FILE], window));
        expect(ts).toEqual({ shown: ['Roll'], after: [] });
    });
});

// ------------------------------------------------------------------------------------------ botPanel stored height

describe('botPanel.applyStoredHeight: the same top as the drag clamp', () => {
    const BP = 'client/UI/botPanel.js';
    const H = [59, 60, 120, 700, 710, 711, 799, 800, 801];
    /** innerHeight 800 (drag top 710) and 100 (drag top 120): which stored heights does each side apply? */
    const results = (W: Any, setInner: (h: number) => void, store: Record<string, string>) => {
        const out: Record<string, (string | null)[]> = {};
        for (const inner of [800, 100]) {
            setInner(inner);
            out[inner] = H.map((h) => {
                store.k = String(h);
                const el = document.createElement('div');
                W.botPanel.applyStoredHeight(el, 'k', '--fv-log-h');
                return el.style.getPropertyValue('--fv-log-h') || null;
            });
        }
        return out;
    };
    const savedInner = Object.getOwnPropertyDescriptor(window, 'innerHeight');
    const savedStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
    afterEach(async () => {
        // botPanel.ts binds its #logUI handler in a jQuery ready callback, which jQuery runs on a timer: let it run
        // while window.botPanel is still there (else it throws after the test, an unhandled error).
        await new Promise((resolve) => setTimeout(resolve, 0));
        for (const [k, d] of [['innerHeight', savedInner], ['localStorage', savedStorage]] as const) {
            delete w[k];
            if (d) Object.defineProperty(window, k, d);
        }
        delete w.botPanel;
    });

    it('rejects a stored height above innerHeight - 90 (raw legacy took it up to innerHeight)', () => {
        const store: Record<string, string> = {};
        Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (k: string) => store[k] ?? null } });
        loadPortedFiles([BP], window);
        const ts = results(w, (h) => Object.defineProperty(window, 'innerHeight', { configurable: true, value: h }), store);
        // raw legacy took 711px..800px at innerHeight 800
        expect(ts).toEqual({
            800: [null, '60px', '120px', '700px', '710px', null, null, null, null],
            100: [null, '60px', '120px', null, null, null, null, null, null]
        });
    });
});
