/**
 * PhaseStrategy and the phase strategies built on it (Waiting, Initial, Movement, PreFiring, Fire, Replay), against
 * recorded results (data/recorded/phase.*.json, recorded while still compared with the legacy client; the TS-only
 * replay members and cinematic pass, named below, recorded as the TS answers). The strategies and mathlib are the
 * real files; every other collaborator - managers, UI singletons, tooltip/menu classes, panels, the icon containers -
 * is a RECORDER (support/recorder.ts) answering only where a branch needs a real answer, so the recording covers every
 * call the strategies make, in order.
 *
 * Coverage is broad by construction: for each strategy, every `on…` handler (in the prototype's own enumeration
 * order) runs with three payloads chosen to hit the branches, then every other method runs, then update / done /
 * deactivate. A call that throws is recorded as a throw.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import ported from '../../source/public/client-ts/ported.json';
import { loadJQuery, type PageGlobals } from './support/pageGlobals';
import { DOM, fleet, scenario, world, type State } from './support/phaseScenario';
import { toPlain } from './support/plain';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

const NEEDED = /mathlib|hexagon\/|lib\/coordinateConverter|SimultaneousMovementRule|phaseStrategy\/(PhaseStrategy|WaitingPhaseStrategy|InitialPhaseStrategy|MovementPhaseStrategy|PreFiringPhaseStrategy|FirePhaseStrategy|ReplayPhaseStrategy)\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const STRATEGIES = ['PhaseStrategy', 'WaitingPhaseStrategy', 'InitialPhaseStrategy', 'MovementPhaseStrategy', 'PreFiringPhaseStrategy', 'FirePhaseStrategy', 'ReplayPhaseStrategy'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const PHASE: Record<string, number> = { PhaseStrategy: 2, WaitingPhaseStrategy: 2, InitialPhaseStrategy: 1, MovementPhaseStrategy: 2, PreFiringPhaseStrategy: 5, FirePhaseStrategy: 3, ReplayPhaseStrategy: 4 };

/** The TS ports published on window, driven through phaseScenario's scenario: the recorder world, console and dispatchEvent recorded into the log. */
function runTs(): Record<string, unknown> {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    const state: State = { hex: false, vortexOpen: true, gateOpen: false, coarse: false };
    document.body.innerHTML = DOM;
    const log: unknown[] = [];
    const ships = fleet();
    const w = world(log, state, ships);
    Object.assign(window, w.globals);
    vi.spyOn(window, 'dispatchEvent').mockImplementation((event: Event) => { log.push(['dispatchEvent', event.type]); return true; });
    vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(['console.log', String(a[0])]); });
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { log.push(['console.warn', String(a[0])]); });
    vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { log.push(['console.error', String(a[0])]); });
    loadPortedFiles(FILES, window);
    const result: Record<string, unknown> = scenario(window as unknown as PageGlobals, w, log, state, ships, STRATEGIES, PHASE);
    result.log = toPlain(log);
    return result;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('phase strategies', () => {
    it('make the recorded calls, event for event', async () => {
        const tsResult = runTs();

        // Guards: the scenario reached deep - many calls, few throws (most of those from the pass that
        // calls every method with the same arguments).
        for (const name of STRATEGIES) expect(tsResult[name + ':activate'], name).toEqual({ ok: true });
        expect((tsResult.log as unknown[]).length).toBeGreaterThan(2000);
        for (const name of STRATEGIES) {
            const results = tsResult[name + ':results'] as Any[];
            const threw = results.filter((r) => r[r.length - 1].threw).length;
            expect(threw, `${name}: ${threw} of ${results.length} calls threw`).toBeLessThan(results.length / 3);
        }

        // Recorded: every part but the member lists (shape only) and the log, then the log's first entries written out
        // and the rest as a digest.
        await expectRecorded(Object.fromEntries(Object.entries(tsResult).filter(([k]) => k !== 'log' && !k.endsWith(':keys'))), 'phase.parts');
        await expectRecordedForAll('phase.log', tsResult.log as unknown[], (e) => e, 800);

        // TS-only members (the replay going on through the turns, 4ba952b58 / 3fd3a8248)
        expect(tsResult['ReplayPhaseStrategy:keys']).toEqual(expect.arrayContaining(['chaining', 'prefetched']));
        // ...and the cinematic replay's show/hide pass (replaySettings.showCinematicHidden: the facing arrows, the ballistics' areas)
        const cinematicPass = (e: Any) => (e[0] === 'set' && /^icon\d+\.facingArrowSprite\.mesh\.visible$/.test(e[1])) || (e[0] === 'call' && e[1] === 'ballistic.refreshSceneObjects');
        expect((tsResult.log as Any[]).some(cinematicPass)).toBe(true);
    });
});
