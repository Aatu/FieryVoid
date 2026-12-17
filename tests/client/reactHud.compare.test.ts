/**
 * React UI, the top-bar widgets (Phase 4, React batch 3): backToLobby/, fullScreen/, surrender/ and
 * ewButtons/ (.tsx) against recorded runs (data/recorded/reactHud.*.json, recorded while still compared with the
 * legacy .js, so they hold what legacy did), through the component harness (support/reactHarness.ts). Recorded:
 * the rendered DOM (styled classes as their CSS rules), the calls that leave the component
 * (gamedata.onSurrenderClicked, the Fullscreen API, webglScene.customEvent, window events), the state of
 * the page's #background element, and the errors React reports. The 500 ms polls (Surrender's
 * availability, EwButtons' replay mode) run on fake intervals, stepped across the boundary.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TsBackToLobby from '../../source/public/client-ts/UI/reactJs/backToLobby/BackToLobby';
import TsFullScreen from '../../source/public/client-ts/UI/reactJs/fullScreen/FullScreen';
import TsSurrender from '../../source/public/client-ts/UI/reactJs/surrender/Surrender';
import TsEwButtons from '../../source/public/client-ts/UI/reactJs/ewButtons/EwButtons';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import * as React from 'react';
import {
    click, runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.getElementById('background')?.remove();
});

/** The world being run: steps (built once, shared by both worlds) reach its tools and globals through this. */
let current: WorldTools | undefined;
const world = (): WorldTools => {
    if (!current) throw new Error('no world');
    return current;
};
const g = (): Any => (globalThis as Any).gamedata;

const fire = (element: Element | null | undefined, type: string) => {
    if (!element) return; // a button that is not rendered (the sound button outside replay) in both worlds
    const init = { bubbles: true, cancelable: true };
    element.dispatchEvent(type.startsWith('touch') ? new Event(type, init) : new MouseEvent(type, init));
};
const tick = (ms: number): Step => ({ label: `tick ${ms}`, run: () => vi.advanceTimersByTime(ms) });

/** A TS run, taken for the current test's recording (error texts without the TS port's `window.`, as the legacy
 *  comparison compared them: legacy said bare `X`). */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push({ errors: actual.errors.map((e) => e.replace(/\bwindow\./g, '')), calls: actual.calls, snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: s.dom })) });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactHud.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactHud.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
    await recordRuns(index === 0 ? base : `${base}.${index + 1}`, runs);
});

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`); a recording takes that many
 *  written out and the rest as a count and a digest. */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

/** Recorded runs: every TS run in `<name>.seeds` (as many written out whole as fit in `budget`, the rest as a digest);
 *  when not even the first fits, `<name>.firstSeed` writes out the first run's snapshots, calls and errors line by
 *  line, as far as `budget` goes, so a change there shows as a readable diff. */
async function recordRuns(name: string, runs: readonly RecordedRun[], budget = 25_000): Promise<void> {
    const shown = fitting(runs, budget);
    await expectRecordedForAll(`${name}.seeds`, runs, (r) => r, shown);
    if (shown > 0) return;
    const r = runs[0]!;
    const lines = [...r.snapshots, ...r.calls.map((call) => ({ call })), { errors: r.errors }];
    await expectRecordedForAll(`${name}.firstSeed`, lines, (e) => e, fitting(lines, budget, 1));
}

/** Both worlds' intervals are cleared on unmount (the harness unmounts each world after its steps). */
const expectNoTimers = () => expect(vi.getTimerCount()).toBe(0);

describe('backToLobby/', () => {
    it('BackToLobby renders the same link', () => {
        const run = runRecorded(TsBackToLobby, {
            label: 'BackToLobby', setup: () => ({ props: { ignored: 1 } })
        });
        expect(JSON.stringify(run.snapshots[0]?.dom)).toContain('games.php');
    });
});

// ── FullScreen ─────────────────────────────────────────────────────────────────────────────────

const ELEMENT_KEYS = ['fullscreenElement', 'mozFullScreenElement', 'webkitFullscreenElement', 'msFullscreenElement'];
const REQUEST_KEYS = ['requestFullscreen', 'mozRequestFullScreen', 'webkitRequestFullScreen', 'msRequestFullscreen'];
const CANCEL_KEYS = ['exitFullscreen', 'mozCancelFullScreen', 'webkitExitFullscreen', 'msExitFullscreen'];

function clearFullscreenApi() {
    const docEl = document.documentElement as Any;
    for (const key of REQUEST_KEYS) delete docEl[key];
    for (const key of [...CANCEL_KEYS, ...ELEMENT_KEYS]) delete (document as Any)[key];
}

describe('fullScreen/', () => {
    afterEach(clearFullscreenApi);

    it('requests or cancels through whichever (prefixed) API the browser has', () => {
        const random = createRandom(301);
        let requests = 0;
        let cancels = 0;
        let throws = 0;
        for (let run = 0; run < 120; run++) {
            // Which API members exist, and which "current fullscreen element" is set, per click.
            const requestsPresent = REQUEST_KEYS.map(() => random.chance(0.5));
            const cancelsPresent = CANCEL_KEYS.map(() => random.chance(0.5));
            // at least one of each: with none legacy throws on the click, the TS client does nothing (fixes.reactWindow.test.ts)
            if (!requestsPresent.includes(true)) requestsPresent[run % 4] = true;
            if (!cancelsPresent.includes(true)) cancelsPresent[run % 4] = true;
            const clicks = Array.from({ length: 3 }, () => ELEMENT_KEYS.map(() => random.chance(0.2) ? random.pick([{}, 1, 'x']) : random.pick([null, undefined, 0, ''])));
            const result = runRecorded(TsFullScreen, {
                label: `FullScreen ${run}`,
                setup: (tools) => {
                    clearFullscreenApi();
                    const docEl = document.documentElement as Any;
                    REQUEST_KEYS.forEach((key, i) => {
                        if (requestsPresent[i]) docEl[key] = tools.spy(`documentElement.${key}`, function (this: unknown) { tools.log.push(['this', this === document.documentElement]); });
                    });
                    CANCEL_KEYS.forEach((key, i) => {
                        if (cancelsPresent[i]) (document as Any)[key] = tools.spy(`document.${key}`, function (this: unknown) { tools.log.push(['this', this === document]); });
                    });
                    return { props: {} };
                },
                steps: clicks.map((elements, i) => ({
                    label: `click ${i}`,
                    run: (container) => {
                        ELEMENT_KEYS.forEach((key, k) => { Object.defineProperty(document, key, { value: elements[k], configurable: true, writable: true }); });
                        click(container.firstElementChild as Element);
                    }
                }))
            });
            requests += result.calls.filter((c) => String(c[1]).startsWith('documentElement.')).length;
            cancels += result.calls.filter((c) => String(c[1]).startsWith('document.')).length;
            throws += result.errors.length;
        }
        expect(requests).toBeGreaterThan(40);
        expect(cancels).toBeGreaterThan(20);
        expect(throws).toBe(0);
    });
});

// ── Surrender ──────────────────────────────────────────────────────────────────────────────────

const STATUSES = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'SURRENDERED', 'FINISHED', 'LOBBY', 'active'];
const SURRENDERED = [null, undefined, null, undefined, null, undefined, 0, 3, '2'];

interface SurrenderState {
    replay: unknown;
    inGame: unknown;
    status: string;
    thisplayer: number;
    slots: Record<string, { playerid: unknown; surrendered: unknown }>;
}

function surrenderState(random: ReturnType<typeof createRandom>): SurrenderState {
    const thisplayer = random.int(1, 4);
    const slots: SurrenderState['slots'] = {};
    for (let i = 1, n = random.int(0, 4); i <= n; i++) {
        slots[String(i)] = {
            playerid: random.pick([thisplayer, String(thisplayer), random.int(1, 4), random.int(1, 4)]),
            surrendered: random.pick(SURRENDERED)
        };
    }
    return {
        replay: random.pick([false, false, false, true, 0, undefined, 1]),
        inGame: random.pick([true, true, true, true, false, 1]),
        status: random.pick(STATUSES),
        thisplayer,
        slots
    };
}

function applySurrenderState(gamedata: Any, state: SurrenderState) {
    gamedata.replay = state.replay;
    gamedata.status = state.status;
    gamedata.thisplayer = state.thisplayer;
    gamedata.slots = JSON.parse(JSON.stringify(state.slots, (_k, v) => (v === undefined ? '__undef' : v)), (_k, v) => (v === '__undef' ? undefined : v));
    gamedata._inGame = state.inGame;
}

describe('surrender/', () => {
    it('shows, hides (polled) and clicks the same', () => {
        const random = createRandom(302);
        let shown = 0;
        let hidden = 0;
        let clicks = 0;
        for (let run = 0; run < 150; run++) {
            const states = Array.from({ length: 4 }, () => surrenderState(random));
            const withAssets = random.chance(0.6);
            const steps: Step[] = [];
            for (const state of states.slice(1)) {
                steps.push({ label: 'click', run: (container) => { if (container.firstElementChild) click(container.firstElementChild); } });
                steps.push({ label: 'change', run: () => applySurrenderState(g(), state) });
                steps.push(tick(499), tick(1));
            }
            const result: ComponentRun = runRecorded(TsSurrender, {
                label: `Surrender ${run}`,
                setup: (tools) => {
                    current = tools;
                    const gamedata: Any = {
                        isPlayerInGame() { return this._inGame; },
                        onSurrenderClicked: tools.spy('gamedata.onSurrenderClicked')
                    };
                    applySurrenderState(gamedata, states[0] as SurrenderState);
                    const globals: Record<string, unknown> = { gamedata };
                    globals.AssetManager = withAssets ? { getSmartImagePath: (path: string) => path.replace('.png', '.webp?v=7') } : undefined;
                    return { props: {}, globals };
                },
                steps
            });
            expectNoTimers();
            for (const snapshot of result.snapshots) {
                if (JSON.stringify(snapshot.dom) === '[]') hidden++;
                else shown++;
            }
            clicks += result.calls.length;
        }
        expect(shown).toBeGreaterThan(150);
        expect(hidden).toBeGreaterThan(150);
        expect(clicks).toBeGreaterThan(40);
    });

    it('renders nothing without gamedata, and the plain icon path without AssetManager', () => {
        runRecorded(TsSurrender, {
            label: 'no gamedata', setup: () => ({ props: {}, globals: { gamedata: undefined, AssetManager: undefined } }), steps: [tick(500)]
        });
        const run = runRecorded(TsSurrender, {
            label: 'no AssetManager',
            setup: () => ({ props: {}, globals: { gamedata: { replay: false, status: 'ACTIVE', slots: [], thisplayer: 1, isPlayerInGame: () => true }, AssetManager: undefined } })
        });
        expect(JSON.stringify(run.snapshots[0]?.dom)).toContain('./img/surrender_icon1.png');
        expectNoTimers();
    });
});

// ── EwButtons ──────────────────────────────────────────────────────────────────────────────────

/** #background's inline style, logged after every step (setBackground's outcome outside the component). */
const logBackground = () => {
    const bg = document.getElementById('background');
    world().log.push(['#background', bg ? [bg.style.backgroundImage, bg.style.backgroundColor] : null]);
};
const BUTTON_COUNT = 8;
const BUTTON_EVENTS = ['mousedown', 'mouseup', 'touchstart', 'touchend', 'mousedown', 'mousedown'];
const WINDOW_EVENTS = ['LoSToggled', 'HexNumbersToggled', 'BackgroundToggled', 'BackgroundPreferenceChanged', 'soundToggled'];

function ewStep(random: ReturnType<typeof createRandom>, sceneShape = "full"): Step {
    const kind = random.int(0, 9);
    if (kind <= 4) {
        let index = random.int(0, BUTTON_COUNT - 1);
        // LoS / Hex without customEvent: legacy flipped its own state before throwing, the TS button follows the strategy only
        if (sceneShape !== "full" && (index === 4 || index === 5)) index = 0;
        const type = random.pick(BUTTON_EVENTS);
        return { label: `${type} button ${index}`, run: (container) => fire(container.firstElementChild?.children[index], type) };
    }
    if (kind <= 7) {
        const name = random.pick(WINDOW_EVENTS);
        const detail = random.pick([undefined, null, { off: true }, { off: false }, { off: 1 }, {}]);
        const showLoS = random.pick([true, false, undefined]);
        const playAudio = random.pick([true, false, undefined]);
        return {
            label: `window ${name}`,
            run: () => {
                g().showLoS = showLoS;
                g().playAudio = playAudio;
                window.dispatchEvent(detail === undefined ? new CustomEvent(name) : new CustomEvent(name, { detail }));
            }
        };
    }
    if (kind === 8 && random.chance(0.5)) {
        // Something else repaints the page background (setBackground keeps the image it saw first).
        const image = random.pick(['url("./img/maps/b.jpg")', '', 'url("./img/maps/c.png")']);
        return { label: `#background image ${image}`, run: () => { const bg = document.getElementById('background'); if (bg) bg.style.backgroundImage = image; } };
    }
    const replay = random.pick([true, false, 0]);
    const inGame = random.pick([true, false]);
    const ms = random.pick([499, 500, 1000]);
    return { label: `replay ${String(replay)}/${String(inGame)} +${ms}`, run: () => { g().replay = replay; g()._inGame = inGame; vi.advanceTimersByTime(ms); } };
}

describe('ewButtons/', () => {
    it('toggles, follows window events and replay mode, and switches #background the same', () => {
        const random = createRandom(303);
        const counts: Record<string, number> = {};
        let errors = 0;
        for (let run = 0; run < 120; run++) {
            const playAudio = random.pick([true, false, undefined]);
            const replay = random.pick([true, false, false]);
            const inGame = random.pick([true, true, false]);
            const options = random.pick(['none', 'hide', 'show']);
            const background = random.pick(['url("./img/maps/a.jpg")', '', 'none', 'absent']);
            const sceneShape = random.pick(['full', 'full', 'full', 'no customEvent']);
            const steps: Step[] = [];
            for (let i = 0; i < 25; i++) {
                const step = ewStep(random, sceneShape);
                steps.push({ label: step.label, run: (container) => { step.run(container); logBackground(); } });
            }
            const result = runRecorded(TsEwButtons, {
                label: `EwButtons ${run}`,
                setup: (tools) => {
                    current = tools;
                    document.getElementById('background')?.remove();
                    if (background !== 'absent') {
                        const bg = document.createElement('div');
                        bg.id = 'background';
                        bg.style.backgroundImage = background;
                        document.body.appendChild(bg);
                    }
                    // as the phase strategy (onToggleLoS / onToggleHexNumbers): the TS buttons follow these events only (fixes.reactWindow.test.ts)
                    const customEvent = tools.spy('webglScene.customEvent', (name: string, payload: Any) => {
                        if (payload && payload.up) return;
                        if (name === 'ToggleLoS') { gamedata.showLoS = !gamedata.showLoS; window.dispatchEvent(new CustomEvent('LoSToggled')); }
                        if (name === 'ToggleHexNumbers') window.dispatchEvent(new CustomEvent('HexNumbersToggled'));
                    });
                    const gamedata: Any = { playAudio, replay, showLoS: false, _inGame: inGame, isPlayerInGame() { return this._inGame; } };
                    const globals: Record<string, unknown> = {
                        gamedata,
                        webglScene: sceneShape === 'full' ? { customEvent } : {},
                        gameOptions: options === 'none' ? undefined : { get: (key: string) => key === 'hideMapBackground' && options === 'hide' }
                    };
                    return { props: {}, globals };
                },
                steps
            });
            expectNoTimers();
            for (const call of result.calls) {
                const key = call[0] === 'call' ? String((call[2] as Any[])[0]) : String(call[0]);
                counts[key] = (counts[key] ?? 0) + 1;
            }
            errors += result.errors.length;
        }
        for (const name of ['ShowFriendlyEW', 'ShowEnemyEW', 'ToggleFriendlyBallisticLines', 'ToggleEnemyBallisticLines', 'ToggleLoS', 'ToggleHexNumbers', 'ToggleSound', 'MapBackgroundSet']) {
            expect(counts[name] ?? 0, name).toBeGreaterThan(10);
        }
        expect(counts['#background']).toBeGreaterThan(1000);
        expect(errors).toBeGreaterThan(0); // webglScene without customEvent: the toggles throw (both worlds)
        expect(errors).toBeLessThan(800);
    });

    it('window listeners are removed on unmount', () => {
        const run = runRecorded(TsEwButtons, {
            label: 'unmount',
            setup: (tools) => {
                current = tools;
                return { props: {}, globals: { gamedata: { playAudio: true, replay: true, isPlayerInGame: () => true }, webglScene: { customEvent: tools.spy('webglScene.customEvent') } } };
            }
        });
        expect(snapshotText(run.snapshots[0]?.dom)).toBe('');
        const add = vi.spyOn(window, 'addEventListener');
        const remove = vi.spyOn(window, 'removeEventListener');
        for (const Component of [TsEwButtons]) {
            add.mockClear();
            remove.mockClear();
            runComponent(Component, {
                label: 'listeners',
                setup: () => ({ props: {}, globals: { gamedata: { playAudio: true, replay: false, isPlayerInGame: () => true }, webglScene: {} } })
            });
            const added = add.mock.calls.filter((c) => WINDOW_EVENTS.includes(String(c[0]))).map((c) => [c[0], c[1]]);
            const removed = remove.mock.calls.filter((c) => WINDOW_EVENTS.includes(String(c[0]))).map((c) => [c[0], c[1]]);
            expect(added.length).toBe(5);
            expect(removed).toEqual(added);
        }
        expectNoTimers();
    });
});
