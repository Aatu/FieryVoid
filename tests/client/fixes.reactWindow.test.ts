/**
 * ts-client-fixes, React ship window and UI: PlayerSettingsForm logged the settings on every row of every render and
 * "keydown" on every key press (leftover debugging); FullScreen threw on a click in a browser without the Fullscreen
 * API and left a refused request's promise rejection unhandled; Mine/FighterDamageMenu.setRemaining ran parseInt on a
 * number, so a typed value of 1e21 or more ("1e+22") became 1 instead of the maximum.
 * The legacy React files are not patched (support/legacyFixes.ts covers the non-React legacy only), so each test
 * runs the unpatched legacy component next to the TS one: the same answers where legacy worked, the fix where it was
 * wrong. The compare tests (reactHud, reactDamageMenus) leave the fixed cases out.
 * EwButtons (user ruling): the LoS / Hex buttons no longer set their own state and dispatch LoSToggled /
 * HexNumbersToggled to themselves; the state follows the phase strategy's events only, as with the keyboard.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import LegacyPlayerSettingsForm from 'legacyReact/playerSettings/PlayerSettingsForm';
import LegacyFullScreen from 'legacyReact/fullScreen/FullScreen';
import LegacyMineDamageMenu from 'legacyReact/shipWindow/MineDamageMenu';
import LegacyFighterDamageMenu from 'legacyReact/shipWindow/FighterDamageMenu';
import TsPlayerSettingsForm from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettingsForm';
import LegacyEwButtons from 'legacyReact/ewButtons/EwButtons';
import TsEwButtons from '../../source/public/client-ts/UI/reactJs/ewButtons/EwButtons';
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

describe('EwButtons: the LoS and Hex buttons follow the phase strategy', () => {
    type TestStep = { label: string; run: (c: HTMLElement) => void };
    const down = (index: number): TestStep => ({
        label: `down ${index}`,
        run: (c) => { c.firstElementChild?.children[index]?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); }
    });
    function run(Component: Any, strategy: boolean, steps: TestStep[]) {
        const sent: string[] = [];
        const gamedata: Any = { playAudio: true, replay: false, showLoS: false, isPlayerInGame: () => true };
        const customEvent = (name: string, payload: Any) => {
            sent.push(name);
            if (!strategy || (payload && payload.up)) return;
            // what PhaseStrategy.onToggleLoS / onToggleHexNumbers do
            if (name === 'ToggleLoS') { gamedata.showLoS = !gamedata.showLoS; window.dispatchEvent(new CustomEvent('LoSToggled')); }
            if (name === 'ToggleHexNumbers') window.dispatchEvent(new CustomEvent('HexNumbersToggled'));
        };
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
        try {
            const result = runComponent(Component, { label: 'ew', setup: () => ({ props: {}, globals: { gamedata, webglScene: { customEvent } } }), steps });
            return { result, sent, gamedata };
        } finally {
            vi.useRealTimers();
        }
    }
    const button = (dom: unknown, index: number) => JSON.stringify((dom as Any)[0].children[index]);

    it('with the strategy handling the toggle: the same as legacy, and the button follows the toggle', () => {
        const steps = [down(4), down(5), down(4), down(5), down(4)];
        const legacy = run(LegacyEwButtons, true, steps);
        const ts = run(TsEwButtons, true, steps);
        expect(ts.result.snapshots).toEqual(legacy.result.snapshots);
        expect(ts.result.errors).toEqual([]);
        const [first, los1, hex1, los2, hex2, los3] = ts.result.snapshots.map((s) => s.dom);
        expect(button(los1, 4)).not.toBe(button(first, 4)); // LoS on
        expect(button(hex1, 5)).not.toBe(button(first, 5)); // Hex on
        expect(button(los2, 4)).toBe(button(first, 4)); // LoS off
        expect(button(hex2, 5)).toBe(button(first, 5)); // Hex off
        expect(button(los3, 4)).toBe(button(los1, 4));
        expect(ts.gamedata.showLoS).toBe(true);
        expect(ts.sent).toEqual(['ToggleLoS', 'ToggleHexNumbers', 'ToggleLoS', 'ToggleHexNumbers', 'ToggleLoS']);
    });

    it('with no strategy handling it: the event is sent and the button stays as it is', () => {
        const steps = [down(4), down(5)];
        const legacy = run(LegacyEwButtons, false, steps);
        const ts = run(TsEwButtons, false, steps);
        expect(ts.sent).toEqual(['ToggleLoS', 'ToggleHexNumbers']);
        expect(ts.result.snapshots).toEqual(legacy.result.snapshots); // legacy too ends unchanged, by overwriting itself
        const [first, los, hex] = ts.result.snapshots.map((s) => s.dom);
        expect(button(los, 4)).toBe(button(first, 4));
        expect(button(hex, 5)).toBe(button(first, 5));
    });

    it('the keyboard path (the strategy dispatching alone) moves both the same', () => {
        const external = (name: string, showLoS?: boolean): TestStep => ({
            label: name, run: () => { if (showLoS !== undefined) w.gamedata.showLoS = showLoS; window.dispatchEvent(new CustomEvent(name)); }
        });
        const steps = [external('LoSToggled', true), external('HexNumbersToggled'), external('LoSToggled', false), external('HexNumbersToggled')];
        expect(run(TsEwButtons, true, steps).result.snapshots).toEqual(run(LegacyEwButtons, true, steps).result.snapshots);
    });

    it('a click no longer dispatches LoSToggled / HexNumbersToggled itself', () => {
        const heard: string[] = [];
        const listen = (e: Event) => heard.push(e.type);
        window.addEventListener('LoSToggled', listen);
        window.addEventListener('HexNumbersToggled', listen);
        try {
            run(LegacyEwButtons, false, [down(4), down(5)]);
            expect(heard).toEqual(['LoSToggled', 'HexNumbersToggled']);
            heard.length = 0;
            run(TsEwButtons, false, [down(4), down(5)]);
            expect(heard).toEqual([]);
        } finally {
            window.removeEventListener('LoSToggled', listen);
            window.removeEventListener('HexNumbersToggled', listen);
        }
    });
});
