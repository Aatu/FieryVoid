/**
 * ts-client-fixes, React ship window and UI: PlayerSettingsForm logged the settings on every row of every render and
 * "keydown" on every key press (leftover debugging); FullScreen threw on a click in a browser without the Fullscreen
 * API and left a refused request's promise rejection unhandled; Mine/FighterDamageMenu.setRemaining ran parseInt on a
 * number, so a typed value of 1e21 or more ("1e+22") became 1 instead of the maximum.
 * The legacy React files are not patched (support/legacyFixes.ts covers the non-React legacy only), so each test
 * runs the unpatched legacy component next to the TS one: the same answers where legacy worked, the fix where it was
 * wrong. The compare tests (reactHud, reactDamageMenus) leave the fixed cases out.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import LegacyPlayerSettingsForm from 'legacyReact/playerSettings/PlayerSettingsForm';
import LegacyFullScreen from 'legacyReact/fullScreen/FullScreen';
import LegacyMineDamageMenu from 'legacyReact/shipWindow/MineDamageMenu';
import LegacyFighterDamageMenu from 'legacyReact/shipWindow/FighterDamageMenu';
import TsPlayerSettingsForm from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettingsForm';
import TsFullScreen from '../../source/public/client-ts/UI/reactJs/fullScreen/FullScreen';
import TsMineDamageMenu from '../../source/public/client-ts/UI/reactJs/shipWindow/MineDamageMenu';
import TsFighterDamageMenu from '../../source/public/client-ts/UI/reactJs/shipWindow/FighterDamageMenu';
import { click, find, keyDown, runComponent } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const w = window as Any;

afterEach(() => {
    vi.restoreAllMocks();
    for (const key of ['requestFullscreen']) delete (document.documentElement as Any)[key];
    for (const key of ['exitFullscreen', 'fullscreenElement']) delete (document as Any)[key];
    delete w.battleDamage;
});

describe('PlayerSettingsForm: no debugging output', () => {
    const KEY = { keyCode: 65, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };
    const settings = () => Object.fromEntries(['ShowAllEW', 'ShowFriendlyEW', 'ShowEnemyEW', 'ShowAllBallistics', 'ShowFriendlyBallistics',
        'ShowEnemyBallistics', 'ToggleLoS', 'ToggleHexNumbers', 'ToggleBackground', 'CloseAllWindows', 'TogglePlayPause', 'ToggleSound']
        .map((k) => [k, { ...KEY }]).concat([['ZoomLevelToStrategic', 0 as Any]]));

    function run(Component: Any) {
        const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
        const result = runComponent(Component, {
            label: 'form',
            setup: () => ({ props: { settings: settings(), set: () => undefined, save: () => undefined, close: () => undefined } }),
            steps: [{ label: 'key', run: (c) => keyDown(find(c, 'input'), { keyCode: 66 }) }]
        });
        const calls = log.mock.calls.length;
        log.mockRestore();
        return { result, calls };
    }

    it('renders and takes a key the same, without logging', () => {
        const legacy = run(LegacyPlayerSettingsForm);
        const ts = run(TsPlayerSettingsForm);
        expect(ts.result.snapshots).toEqual(legacy.result.snapshots);
        expect(ts.result.errors).toEqual([]);
        expect(legacy.calls).toBeGreaterThan(13); // the old leftovers
        expect(ts.calls).toBe(0);
    });
});

describe('FullScreen: a browser without the API, a refused request', () => {
    const clickIt = (Component: Any) => runComponent(Component, {
        label: 'fs', setup: () => ({ props: {} }), steps: [{ label: 'click', run: (c) => click(c.firstElementChild as Element) }]
    });

    it('no Fullscreen API at all: legacy threw, the TS client does nothing', () => {
        expect(clickIt(LegacyFullScreen).errors.length).toBeGreaterThan(0);
        expect(clickIt(TsFullScreen).errors).toEqual([]);
    });

    it('a request but no exit member while in full screen: legacy threw on the exit, TS does nothing', () => {
        const request = vi.fn();
        (document.documentElement as Any).requestFullscreen = request;
        Object.defineProperty(document, 'fullscreenElement', { value: document.body, configurable: true, writable: true });
        expect(clickIt(LegacyFullScreen).errors.length).toBeGreaterThan(0);
        expect(clickIt(TsFullScreen).errors).toEqual([]);
        expect(request).not.toHaveBeenCalled();
    });

    it('requests and exits as legacy; a rejected request is handled', async () => {
        const rejected = Promise.reject(new Error('refused'));
        const handled = vi.spyOn(rejected, 'catch');
        const request = vi.fn(() => rejected);
        const exit = vi.fn(() => Promise.resolve());
        (document.documentElement as Any).requestFullscreen = request;
        (document as Any).exitFullscreen = exit;
        expect(clickIt(TsFullScreen).errors).toEqual([]);
        expect(request).toHaveBeenCalledTimes(1);
        expect(request.mock.contexts[0]).toBe(document.documentElement);
        expect(handled).toHaveBeenCalledTimes(1);
        await Promise.resolve();

        Object.defineProperty(document, 'fullscreenElement', { value: document.body, configurable: true, writable: true });
        expect(clickIt(TsFullScreen).errors).toEqual([]);
        expect(exit).toHaveBeenCalledTimes(1);
        expect(exit.mock.contexts[0]).toBe(document);
        expect(request).toHaveBeenCalledTimes(1);
    });
});

describe('Mine/FighterDamageMenu.setRemaining: a long typed value clamps to the maximum', () => {
    const MAX = 12;
    function remainingAfter(Menu: Any, setter: 'setMine' | 'setFighter', value: number): number {
        const set = vi.fn();
        w.battleDamage = { [setter]: set };
        const menu = new Menu({ ship: { id: 1 } });
        menu.maxHealth = () => MAX;
        menu.refresh = () => undefined;
        menu.setRemaining(2, value);
        expect(set).toHaveBeenCalledTimes(1);
        expect(set.mock.calls[0]?.[1]).toBe(2);
        return MAX - set.mock.calls[0]?.[2].d;
    }

    for (const [name, Legacy, Ts, setter] of [
        ['MineDamageMenu', LegacyMineDamageMenu, TsMineDamageMenu, 'setMine'],
        ['FighterDamageMenu', LegacyFighterDamageMenu, TsFighterDamageMenu, 'setFighter']
    ] as const) {
        it(`${name}: same as legacy below 1e21, the maximum (not 1) from there on`, () => {
            // (400 typed nines parse to Infinity, which legacy's parseInt turned into NaN and so the maximum)
            for (const value of [-5, 0, 1, 2, 7, 11, 12, 13, 999, 1e20, NaN, 2.5, parseInt('9'.repeat(400), 10)]) {
                expect(remainingAfter(Ts, setter, value), String(value)).toBe(remainingAfter(Legacy, setter, value));
            }
            for (const value of [1e21, 9999999999999999999999]) {
                expect(remainingAfter(Legacy, setter, value), String(value)).toBe(1);
                expect(remainingAfter(Ts, setter, value), String(value)).toBe(MAX);
            }
        });
    }
});
