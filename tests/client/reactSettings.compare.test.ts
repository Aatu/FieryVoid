/**
 * React UI, first group (Phase 4): styled/ (theme and the shared shells), common/ (Tooltip,
 * InputAndLabel) and playerSettings/ (the ⚙ button and the key-binding form), legacy .js vs .tsx,
 * through the component harness (support/reactHarness.ts): same seeded props, same clicks, keys and
 * input changes; compared on the rendered DOM (with each styled class as its CSS rules), the calls
 * that leave the component, and the errors React reports.
 */
import * as React from 'react';
import styled from 'styled-components';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as LegacyStyled from 'legacyReact/styled';
import LegacyTheme from 'legacyReact/styled/theme';
import * as LegacyCommon from 'legacyReact/common';
import LegacyPlayerSettings from 'legacyReact/playerSettings/PlayerSettings';
import LegacyPlayerSettingsForm from 'legacyReact/playerSettings/PlayerSettingsForm';
import * as TsStyled from '../../source/public/client-ts/UI/reactJs/styled/index';
import TsTheme from '../../source/public/client-ts/UI/reactJs/styled/theme';
import * as TsCommon from '../../source/public/client-ts/UI/reactJs/common/index';
import TsPlayerSettings from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettings';
import TsPlayerSettingsForm from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettingsForm';
import { createRandom } from './support/random';
import { toPlain } from './support/plain';
import {
    changeValue, click, expectSameComponent, find, keyDown, snapshotText,
    type ComponentScenario, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Legacy = { styled: LegacyStyled as Any, common: LegacyCommon as Any };
const Ts = { styled: TsStyled as Any, common: TsCommon as Any };

beforeEach(() => {
    // PlayerSettingsForm logs on every render and key press.
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

/** Wrap a named export of a module in a component, so both worlds render "the same" one. */
const exportOf = (module: Any, name: string) => (props: Any) => React.createElement(module[name], props);

describe('styled/', () => {
    it('theme and the module shapes are the same', () => {
        expect(toPlain(TsTheme)).toEqual(toPlain(LegacyTheme));
        expect(Object.keys(Ts.styled).sort()).toEqual(Object.keys(Legacy.styled).sort());
        expect(Object.keys(Ts.common).sort()).toEqual(Object.keys(Legacy.common).sort());
        expect(Ts.styled.theme).toBe(TsTheme);
    });

    for (const name of ['Container', 'ContainerShadowed', 'Backdrop', 'Title', 'SubTitle']) {
        it(`${name} renders the same`, () => {
            const run = expectSameComponent(exportOf(Legacy.styled, name), exportOf(Ts.styled, name), {
                label: name,
                setup: () => ({ props: { className: 'outer', id: 'x', children: ['text ', React.createElement('b', { key: 1 }, 'bold')] } })
            });
            expect(snapshotText(run.snapshots[0]?.dom)).toBe('text bold');
        });
    }

    it('Clickable (a css fragment) styles the same', () => {
        const LegacyBox = styled.div`${Legacy.styled.Clickable} color: red;`;
        const TsBox = styled.div`${Ts.styled.Clickable} color: red;`;
        const run = expectSameComponent(LegacyBox, TsBox, { label: 'Clickable', setup: () => ({ props: { children: 'c' } }) });
        expect(JSON.stringify(run.snapshots[0]?.dom)).toContain('cursor:pointer');
    });
});

describe('common/', () => {
    it('Tooltip, TooltipHeader and every TooltipEntry variant render the same', () => {
        for (const name of ['Tooltip', 'TooltipHeader']) {
            expectSameComponent(exportOf(Legacy.common, name), exportOf(Ts.common, name), {
                label: name,
                setup: () => ({ props: { className: 'extra', children: 'tip' } })
            });
        }
        let variants = 0;
        for (const $type of [undefined, 'good', 'bad', 'other', '']) {
            for (const $important of [undefined, true, false]) {
                for (const $space of [undefined, true, 0]) {
                    const run = expectSameComponent(exportOf(Legacy.common, 'TooltipEntry'), exportOf(Ts.common, 'TooltipEntry'), {
                        label: `TooltipEntry ${$type} ${$important} ${$space}`,
                        setup: () => ({ props: { $type, $important, $space, children: 'entry' } })
                    });
                    expect(JSON.stringify(run.snapshots[0]?.dom)).toContain($type === 'bad' ? '#ff7b3f' : $type === 'good' ? '#6fc126' : 'white');
                    variants++;
                }
            }
        }
        expect(variants).toBe(45);
    });

    it('InputAndLabel: render, key presses and typing reach the same callbacks', () => {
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
            expectSameComponent(Legacy.common.InputAndLabel, Ts.common.InputAndLabel, scenario);
        }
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
    it('the button, the form, key bindings, zoom typing and closing match over seeded settings', () => {
        let calls = 0;
        let sets = 0;
        for (let seed = 1; seed <= 16; seed++) {
            const run = expectSameComponent(LegacyPlayerSettings, TsPlayerSettings, {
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
    });

    it('a binding with an unknown key code fails to render the same way', () => {
        const run = expectSameComponent(LegacyPlayerSettings, TsPlayerSettings, {
            label: 'unbound key',
            setup: (tools) => ({ props: settingsProps(tools, 99, true) }),
            steps: [{ label: 'open', run: (c) => click(find(c, 'div')) }]
        });
        expect(run.errors.join()).toContain('toUpperCase');
    });

    it('the form on its own: close is the props callback, and a rerender with new settings shows them', () => {
        expectSameComponent(LegacyPlayerSettingsForm, TsPlayerSettingsForm, {
            label: 'form',
            setup: (tools) => ({ props: { ...settingsProps(tools, 5), close: tools.spy('close') } }),
            steps: [
                { label: 'close button', run: (c) => click(find(c, '[title="Close"]')) },
                { label: 'overlay', run: (c) => click(find(c, 'div')) },
                { label: 'panel', run: (c) => click(find(c, 'div', 1)) }
            ],
            rerender: (tools) => ({ ...settingsProps(tools, 6), close: tools.spy('close') })
        });
    });
});
