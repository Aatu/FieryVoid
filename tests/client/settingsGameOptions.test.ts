/**
 * The settings dialog (the gear) shows game.php's #gameoptions: display options, Saved Orders and Save Fleet. It borrows
 * the element while open and puts it back where it was; pages without it show the dialog as before.
 */
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { loadJQuery } from './support/pageGlobals';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PlayerSettings from '../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettings';
import { Settings } from '../../source/public/client-ts/Settings';

let root: Root;
let shown: number;
const byId = (id: string) => document.getElementById(id) as HTMLElement;
const click = (element: Element) => act(() => { element.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const isOpen = () => document.querySelector('[title="Close"]') !== null;
const open = () => click(byId('mount').firstElementChild!);

function page(panel: string) {
    document.body.innerHTML = `${panel}<div id="after"></div><div id="mount"></div>`;
    shown = 0;
    window.$('#gameoptions').on('onshow', () => { shown++; });
    root = createRoot(byId('mount'));
    act(() => root.render(React.createElement(PlayerSettings, new Settings({}))));
}

beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    loadJQuery();
});
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; });

const PANEL = '<div id="gameoptions" style="display:none"><input type="checkbox" id="box">'
    + '<input type="button" id="fleetSaveButton"></div>';

describe('game options in the settings dialog', () => {
    it('shows the panel while open, tells it so, and puts it back hidden when closed', () => {
        page(PANEL);
        expect(byId('mount').contains(byId('gameoptions'))).toBe(false);
        for (let round = 1; round <= 2; round++) {
            open();
            expect(byId('mount').contains(byId('gameoptions'))).toBe(true);
            expect(byId('gameoptions').style.display).toBe('');
            expect(shown).toBe(round);
            click(document.querySelector('[title="Close"]')!);
            expect(byId('gameoptions').style.display).toBe('none');
            expect(byId('gameoptions').nextElementSibling).toBe(byId('after'));
        }
    });

    it('a button in it does its job and closes the dialog; a checkbox leaves it open', () => {
        page(PANEL);
        const saved = vi.fn();
        window.$('#fleetSaveButton').on('click', saved);
        open();
        click(byId('box'));
        expect(isOpen()).toBe(true);
        click(byId('fleetSaveButton'));
        expect(saved).toHaveBeenCalledTimes(1);
        expect(isOpen()).toBe(false);
        expect(byId('gameoptions')).not.toBeNull();
    });

    it('opens without the panel too', () => {
        page('');
        open();
        expect(isOpen()).toBe(true);
    });
});
