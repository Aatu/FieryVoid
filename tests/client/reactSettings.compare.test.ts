/**
 * React UI, first group (Phase 4): styled/ (theme and the shared shells), common/ (Tooltip,
 * InputAndLabel) and playerSettings/ (the ⚙ button and the key-binding form), the .tsx against recorded runs
 * (data/recorded/reactSettings.*.json, recorded while still compared with the legacy .js, so they hold what legacy
 * did, except the intro line (no "Reload the page", 2026-12-23) and the TS-only View section of the settings form: default 2D/3D view, a5072ae0c, and the 3D camera mouse
 * buttons, 3400aebf6), through the component harness (support/reactHarness.ts): seeded props, clicks, keys and
 * input changes; recorded: the rendered DOM (with each styled class as its CSS rules), the calls that leave the
 * component, and the errors React reports.
 */
import * as React from 'react';
import styled from 'styled-components';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as TsStyled from '../../source/public/client-ts/UI/reactJs/styled/index';
import TsTheme from '../../source/public/client-ts/UI/reactJs/styled/theme';
import * as TsCommon from '../../source/public/client-ts/UI/reactJs/common/index';
import TsPlayerSettings from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettings';
import TsPlayerSettingsForm from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettingsForm';
import { createRandom } from './support/random';
import { toPlain } from './support/plain';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import {
    changeValue, click, find, keyDown, runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Ts = { styled: TsStyled as Any, common: TsCommon as Any };

beforeEach(() => {
    // PlayerSettingsForm logs on every render and key press.
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

/** The TS runs of the current test (errors, outgoing calls, DOM after each step), recorded by `flush`. */
const taken: ComponentRun[] = [];

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`). */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

/** The current test's TS runs as `<name>.seeds` (as many written out whole as fit in `budget`, the rest as a digest);
 *  when not even the first fits, `<name>.firstSeed` writes out the first run's snapshots, calls and errors line by line. */
async function flush(name: string, budget = 20_000): Promise<void> {
    const runs = taken.splice(0);
    const shown = fitting(runs, budget);
    await expectRecordedForAll(`${name}.seeds`, runs, (r) => r, shown);
    if (shown > 0) return;
    const r = runs[0]!;
    const lines = [...r.snapshots, ...r.calls.map((call) => ({ call })), { errors: r.errors }];
    await expectRecordedForAll(`${name}.firstSeed`, lines, (e) => e, fitting(lines, budget, 1));
}

/** A TS run, taken for the current test's recording. */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push(actual);
    return actual;
}

/** Wrap a named export of a module in a component. */
const exportOf = (module: Any, name: string) => (props: Any) => React.createElement(module[name], props);

describe('styled/', () => {
    it('theme and the module shapes are the same', async () => {
        await expectRecorded({ theme: toPlain(TsTheme), styled: Object.keys(Ts.styled).sort(), common: Object.keys(Ts.common).sort() }, 'reactSettings.shapes');
        expect(Ts.styled.theme).toBe(TsTheme);
    });

    for (const name of ['Container', 'ContainerShadowed', 'Backdrop', 'Title', 'SubTitle']) {
        it(`${name} renders the same`, async () => {
            const run = runRecorded(exportOf(Ts.styled, name), {
                label: name,
                setup: () => ({ props: { className: 'outer', id: 'x', children: ['text ', React.createElement('b', { key: 1 }, 'bold')] } })
            });
            expect(snapshotText(run.snapshots[0]?.dom)).toBe('text bold');
            await flush(`reactSettings.styled.${name}`);
        });
    }

    it('Clickable (a css fragment) styles the same', async () => {
        const TsBox = styled.div`${Ts.styled.Clickable} color: red;`;
        const run = runRecorded(TsBox, { label: 'Clickable', setup: () => ({ props: { children: 'c' } }) });
        expect(JSON.stringify(run.snapshots[0]?.dom)).toContain('cursor:pointer');
        await flush('reactSettings.styled.Clickable');
    });
});

describe('common/', () => {
    it('Tooltip, TooltipHeader and every TooltipEntry variant render the same', async () => {
        for (const name of ['Tooltip', 'TooltipHeader']) {
            runRecorded(exportOf(Ts.common, name), {
                label: name,
                setup: () => ({ props: { className: 'extra', children: 'tip' } })
            });
        }
        let variants = 0;
        for (const $type of [undefined, 'good', 'bad', 'other', '']) {
            for (const $important of [undefined, true, false]) {
                for (const $space of [undefined, true, 0]) {
                    const run = runRecorded(exportOf(Ts.common, 'TooltipEntry'), {
                        label: `TooltipEntry ${$type} ${$important} ${$space}`,
                        setup: () => ({ props: { $type, $important, $space, children: 'entry' } })
                    });
                    expect(JSON.stringify(run.snapshots[0]?.dom)).toContain($type === 'bad' ? '#ff7b3f' : $type === 'good' ? '#6fc126' : 'white');
                    variants++;
                }
            }
        }
        expect(variants).toBe(45);
        await flush('reactSettings.common.tooltip');
    });

    it('InputAndLabel: render, key presses and typing reach the same callbacks', async () => {
        const random = createRandom(4101);
        for (let i = 0; i < 12; i++) {
            const type = random.pick([undefined, 'text', 'number']);
            const value = random.pick(['', 'W', '0.2', 12, 'A + shift']);
            const placeholder = random.pick([undefined, '0', 'type here']);
            const typed = random.pick(['', '5', '0.35', 'abc']);
            const keyCode = random.pick([65, 87, 27, 13, 200]);
            const shiftKey = random.chance(0.5);
            const label = random.chance(0.5) ? `Label ${i}` : React.createElement('i', null, 'node label');
            const keyed = random.chance(0.8);
            const scenario: ComponentScenario = {
                label: `InputAndLabel ${i}`,
                setup: (tools) => ({
                    props: {
                        label, type, value, placeholder,
                        onKeydown: keyed ? (e: Any) => tools.log.push(['call', 'onKeydown', e.keyCode, e.shiftKey, e.type]) : undefined,
                        onChange: (e: Any) => tools.log.push(['call', 'onChange', e.target.value, e.type])
                    }
                }),
                steps: [
                    { label: 'key', run: (c) => keyDown(find(c, 'input'), { keyCode, shiftKey }) },
                    { label: 'type', run: (c) => changeValue(find(c, 'input') as HTMLInputElement, typed) }
                ]
            };
            runRecorded(Ts.common.InputAndLabel, scenario);
        }
        await flush('reactSettings.common.InputAndLabel');
    });
});

// ── playerSettings/ ───────────────────────────────────────────────────────────────────────────

const KEY_CODES = [27, 32, 48, 57, 58, 65, 77, 82, 90];
const ACTIONS = ['ShowAllEW', 'ShowFriendlyEW', 'ShowEnemyEW', 'ShowAllBallistics', 'ShowFriendlyBallistics', 'ShowEnemyBallistics',
    'ToggleLoS', 'ToggleHexNumbers', 'ToggleBackground', 'CloseAllWindows', 'TogglePlayPause', 'ToggleSound'];

/** A Settings stand-in, as UIManager.PlayerSettings(window.Settings) spreads it: settings, set, save. */
function settingsProps(tools: WorldTools, seed: number, unboundKey = false) {
    const random = createRandom(seed);
    const settings: Record<string, Any> = {};
    for (const action of ACTIONS) {
        settings[action] = {
            keyCode: random.pick(KEY_CODES),
            shiftKey: random.chance(0.3), altKey: random.chance(0.2), ctrlKey: random.chance(0.2), metaKey: random.chance(0.1)
        };
    }
    settings.ZoomLevelToStrategic = random.pick([0.2, 0.5, 1]);
    if (unboundKey) settings.ToggleSound = { keyCode: 999, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };
    return {
        settings,
        // Like Settings.set: unknown keys throw, known ones are stored (the form re-reads them).
        set: tools.spy('Settings.set', function (key: string, value: unknown) {
            if (settings[key] === undefined) throw new Error("Unrecognized settings key '" + key + "'");
            settings[key] = value;
        }),
        save: tools.spy('Settings.save')
    };
}

function settingsSteps(seed: number): Step[] {
    const random = createRandom(seed * 7 + 1);
    const steps: Step[] = [{ label: 'open', run: (c) => click(find(c, 'div')) }];
    for (let i = 0; i < 6; i++) {
        const input = random.int(0, 12); // 0-11 the key bindings, 12 the zoom level
        if (input === 12) {
            const typed = random.pick(['0.3', '', '2', 'x']);
            steps.push({ label: `zoom ${typed}`, run: (c) => changeValue(find(c, 'input', 12) as HTMLInputElement, typed) });
        } else {
            const init = {
                keyCode: random.pick([...KEY_CODES, 13, 200, 0]),
                shiftKey: random.chance(0.5), altKey: random.chance(0.3), ctrlKey: random.chance(0.3), metaKey: random.chance(0.2)
            };
            steps.push({ label: `key ${input} ${init.keyCode}`, run: (c) => keyDown(find(c, 'input', input), init) });
        }
    }
    steps.push({ label: 'click inside the panel', run: (c) => click(find(c, 'p')) });
    if (random.chance(0.5)) {
        steps.push({ label: 'close button', run: (c) => click(find(c, '[title="Close"]')) });
    } else {
        steps.push({ label: 'click the overlay', run: (c) => click(find(c, 'div')) });
    }
    steps.push({ label: 'reopen', run: (c) => click(find(c, 'div')) });
    return steps;
}

describe('playerSettings/', () => {
    it('the button, the form, key bindings, zoom typing and closing match over seeded settings', async () => {
        let calls = 0;
        let sets = 0;
        for (let seed = 1; seed <= 16; seed++) {
            const run = runRecorded(TsPlayerSettings, {
                label: `PlayerSettings seed ${seed}`,
                setup: (tools) => ({ props: settingsProps(tools, seed) }),
                steps: settingsSteps(seed)
            });
            expect(snapshotText(run.snapshots[0]?.dom)).toBe('⚙');
            expect(snapshotText(run.snapshots[1]?.dom)).toContain('Player Settings');
            expect(run.errors).toEqual([]);
            calls += run.calls.length;
            sets += run.calls.filter((c) => c[1] === 'Settings.set').length;
        }
        // Guards: key presses and typing really reached Settings (some codes are unbound on purpose).
        expect(sets).toBeGreaterThan(40);
        expect(calls).toBe(sets * 2);
        await flush('reactSettings.playerSettings', 60_000);
    });

    it('a binding with an unknown key code fails to render the same way', async () => {
        const run = runRecorded(TsPlayerSettings, {
            label: 'unbound key',
            setup: (tools) => ({ props: settingsProps(tools, 99, true) }),
            steps: [{ label: 'open', run: (c) => click(find(c, 'div')) }]
        });
        expect(run.errors.join()).toContain('toUpperCase');
        await flush('reactSettings.unboundKey');
    });

    it('the form on its own: close is the props callback, and a rerender with new settings shows them', async () => {
        runRecorded(TsPlayerSettingsForm, {
            label: 'form',
            setup: (tools) => ({ props: { ...settingsProps(tools, 5), close: tools.spy('close') } }),
            steps: [
                { label: 'close button', run: (c) => click(find(c, '[title="Close"]')) },
                { label: 'overlay', run: (c) => click(find(c, 'div')) },
                { label: 'panel', run: (c) => click(find(c, 'div', 1)) }
            ],
            rerender: (tools) => ({ ...settingsProps(tools, 6), close: tools.spy('close') })
        });
        await flush('reactSettings.form');
    });
});
