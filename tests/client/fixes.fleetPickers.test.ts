/**
 * ts-client-fixes, fleet list and pickers: the vortex facing control's double-event guard (one 350ms window shared by
 * all three buttons swallowed a turn quickly followed by Ok, or Ok after a turn, so the second button did nothing).
 * It is now kept per button, as gateSignal's is. As the other fixes.* tests: the TS answers as the UNPATCHED legacy
 * where it worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['UI', '$', 'jQuery'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { vi.useRealTimers(); for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

const FILE = 'client/UI/vortexFacing.js';
const START = 1_700_000_000_000;

function worlds() {
    vi.useFakeTimers({ toFake: ['Date'], now: START });
    const globals = () => ({ $: jq, jQuery: jq, Date: globalThis.Date });
    const raw = createLegacyWorld([FILE], globals(), true);
    const patched = createLegacyWorld([FILE], globals());
    delete w.UI;
    Object.assign(w, { $: jq, jQuery: jq });
    loadPortedFiles([FILE], window);
    return { raw, patched, ts: w as Any };
}

/** Press buttons at the given ms offsets; returns what actually ran (turn steps and confirms). */
function press(W: Any, steps: [string, number, string?][]) {
    const V = W.UI.vortexFacing;
    const ran: unknown[] = [];
    V.turn = (step: number) => { ran.push(step); };
    V.confirm = () => { ran.push('ok'); };
    V.lastActionTime = 0;
    const ev = (type: string) => ({ type, preventDefault: () => undefined, stopPropagation: () => undefined });
    const cb: Record<string, string> = { left: 'turnLeftCallback', right: 'turnRightCallback', ok: 'confirmCallback' };
    for (const [button, at, type] of steps) {
        vi.setSystemTime(START + at);
        V[cb[button]!](ev(type ?? 'click'));
    }
    return ran;
}

describe('vortexFacing double-event guard', () => {
    const cases: { name: string; steps: [string, number, string?][]; fixed: boolean }[] = [
        { name: 'tap on turn (touchstart + ghost click) still turns once', steps: [['right', 0, 'touchstart'], ['right', 300]], fixed: false },
        { name: 'tap on Ok (touchstart + ghost click) confirms once', steps: [['ok', 0, 'touchstart'], ['ok', 300]], fixed: false },
        { name: 'slow presses all act', steps: [['left', 0], ['right', 400], ['ok', 800]], fixed: false },
        { name: 'turn then Ok quickly: Ok now acts', steps: [['right', 0], ['ok', 200]], fixed: true },
        { name: 'left then right quickly: both act', steps: [['left', 0], ['right', 100]], fixed: true },
        { name: 'tapped turn then tapped Ok: Ok acts once (legacy reached it only through the ghost click)', steps: [['left', 0, 'touchstart'], ['left', 300], ['ok', 320, 'touchstart'], ['ok', 600]], fixed: false },
    ];
    for (const c of cases) {
        it(c.name, () => {
            const { raw, patched, ts } = worlds();
            const got = press(ts, c.steps);
            expect(press(patched, c.steps)).toEqual(got);
            const legacy = press(raw, c.steps);
            if (c.fixed) expect(legacy).not.toEqual(got);
            else expect(legacy).toEqual(got);
        });
    }

    it('turn then Ok quickly: exact results', () => {
        const { raw, ts } = worlds();
        expect(press(ts, [['right', 0], ['ok', 200]])).toEqual([1, 'ok']);
        expect(press(raw, [['right', 0], ['ok', 200]])).toEqual([1]);
        expect(press(ts, [['left', 0, 'touchstart'], ['left', 300], ['ok', 320, 'touchstart'], ['ok', 600]])).toEqual([-1, 'ok']);
    });
});
