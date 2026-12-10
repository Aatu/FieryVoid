/**
 * Legacy vs TS: PhaseStrategy and the phase strategies built on it (Waiting, Initial, Movement,
 * PreFiring, Fire, Replay). The strategies and mathlib are the real files of each world; every other
 * collaborator - managers, UI singletons, tooltip/menu classes, panels, the icon containers - is a
 * RECORDER (support/recorder.ts) answering only where a branch needs a real answer, so the comparison
 * covers every call either version makes, in order.
 *
 * Coverage is broad by construction: for each strategy, every `on…` handler (in the legacy
 * prototype's own enumeration order) runs with three payloads chosen to hit the branches, then every
 * other method runs, then update / done / deactivate. A call that throws is compared as a throw.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DROPPED_FILES } from '../../source/public/client-ts/publish';
import ported from '../../source/public/client-ts/ported.json';
import { loadJQuery } from './support/legacyWorld';
import { compareStrategies } from './support/phaseScenario';

const NEEDED = /mathlib|hexagon\/|lib\/coordinateConverter|SimultaneousMovementRule|phaseStrategy\/(PhaseStrategy|WaitingPhaseStrategy|InitialPhaseStrategy|MovementPhaseStrategy|PreFiringPhaseStrategy|FirePhaseStrategy|ReplayPhaseStrategy)\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const STRATEGIES = ['PhaseStrategy', 'WaitingPhaseStrategy', 'InitialPhaseStrategy', 'MovementPhaseStrategy', 'PreFiringPhaseStrategy', 'FirePhaseStrategy', 'ReplayPhaseStrategy'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const PHASE: Record<string, number> = { PhaseStrategy: 2, WaitingPhaseStrategy: 2, InitialPhaseStrategy: 1, MovementPhaseStrategy: 2, PreFiringPhaseStrategy: 5, FirePhaseStrategy: 3, ReplayPhaseStrategy: 4 };

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('phase strategies', () => {
    it('make exactly the calls the legacy ones make, event for event', () => {
        const { legacyResult, tsResult } = compareStrategies(FILES, STRATEGIES, PHASE);

        // Guards: the scenario reached deep - many calls, few throws (most of those from the pass that
        // calls every method with the same arguments).
        for (const name of STRATEGIES) expect(legacyResult[name + ':activate'], name).toEqual({ ok: true });
        expect((legacyResult.log as unknown[]).length).toBeGreaterThan(2000);
        for (const name of STRATEGIES) {
            const results = legacyResult[name + ':results'] as Any[];
            const threw = results.filter((r) => r[r.length - 1].threw).length;
            expect(threw, `${name}: ${threw} of ${results.length} calls threw`).toBeLessThan(results.length / 3);
        }

        // TS-only members (the replay going on through the turns, 4ba952b58 / 3fd3a8248): in the TS, left out of the comparison
        const TS_ONLY = ['chaining', 'prefetched'];
        expect(tsResult['ReplayPhaseStrategy:keys']).toEqual(expect.arrayContaining(TS_ONLY));
        tsResult['ReplayPhaseStrategy:keys'] = (tsResult['ReplayPhaseStrategy:keys'] as string[]).filter((k) => !TS_ONLY.includes(k));
        // ...and the cinematic replay's show/hide pass (replaySettings.showCinematicHidden: the facing arrows, the ballistics' areas)
        const cinematicPass = (e: Any) => (e[0] === 'set' && /^icon\d+\.facingArrowSprite\.mesh\.visible$/.test(e[1])) || (e[0] === 'call' && e[1] === 'ballistic.refreshSceneObjects');
        const tsLog = tsResult.log as Any[];
        expect(tsLog.some(cinematicPass)).toBe(true);
        tsResult.log = tsLog.filter((e) => !cinematicPass(e));
        for (const key of Object.keys(legacyResult)) {
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
    });
});
