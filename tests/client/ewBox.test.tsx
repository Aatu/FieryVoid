/**
 * The EW box above the bottom weapon icons (EwBox.tsx, in WeaponList) with the real ew.ts, the real ship card buttons and
 * the real ShipTooltip helpers: which lines it has, what − and + do, and when they are off or missing.
 */
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WeaponList from '../../source/public/client-ts/UI/reactJs/system/WeaponList';
import { createEw } from '../../source/public/client-ts/ew';
import { createShipTooltip } from '../../source/public/client-ts/UI/ShipTooltip';
import { createShipTooltipMenu } from '../../source/public/client-ts/UI/shipTooltipMenu';
import { createShipTooltipInitialOrdersMenu } from '../../source/public/client-ts/UI/shipTooltipInitialOrdersMenu';
import { loadJQuery } from './support/pageGlobals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const W = window as Any;
const TURN = 3;

let root: Root;
let host: HTMLElement;
let relayed: Any[];
const names = ['ew', 'shipManager', 'gamedata', 'webglScene', 'uiEvents', 'ShipTooltip', 'ShipTooltipInitialOrdersMenu', 'mathlib', 'coordinateConverter', 'nebula', 'Weapon'];
let saved: Record<string, unknown>;

const ship = (id: number, name: string, more: Any = {}): Any => ({ id, name, userid: 1, team: 1, flight: false, systems: [], EW: [], scanner: 6, ...more });
const entry = (from: Any, type: string, amount: number, targetid = -1, turn = TURN) => from.EW.push({ shipid: from.id, type, amount, targetid, turn });

let me: Any, elint: Any, foe: Any, foe2: Any;

function draw(selected: Any) {
    act(() => root.render(<WeaponList ship={selected} gamePhase={W.gamedata.gamephase} />));
}

/** The lines as "TYPE target value", top to bottom. */
const lines = () => [...host.querySelectorAll('button, span')].length === 0 ? [] : [...new Set([...host.querySelectorAll('span')].map((s) => s.parentElement!))]
    .map((row) => [...row.querySelectorAll('span')].map((s) => s.textContent).filter(Boolean).join(' '));
const button = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLButtonElement;
const press = (label: string, type = 'click') => act(() => { button(label).dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true })); });

beforeEach(() => {
    (globalThis as Any).IS_REACT_ACT_ENVIRONMENT = true;
    loadJQuery();
    saved = Object.fromEntries(names.map((n) => [n, W[n]]));
    me = ship(1, 'Agamemnon');
    elint = ship(2, 'Oracle', { elint: true, scanner: 8 });
    foe = ship(11, 'Primus', { userid: 2, team: 2 });
    foe2 = ship(12, 'Demos', { userid: 2, team: 2 });
    const all = [me, elint, foe, foe2];
    relayed = [];
    W.gamedata = {
        turn: TURN, gamephase: 1, waiting: false, replay: false, rules: {}, selectedSystems: [], ships: all, thisplayer: 1,
        getShip: (id: number) => all.find((s) => s.id === id),
        isMyShip: (s: Any) => s.userid === 1, isMyorMyTeamShip: (s: Any) => s.team === 1, isPlayerInGame: () => true
    };
    W.shipManager = {
        isElint: (s: Any) => !!s.elint, hasSpecialAbility: () => false, isAdrift: () => false, isTargetable: () => true, isDockingRider: () => false,
        isDestroyed: () => false, shouldBeHidden: () => false, getPrimaryCnC: () => null, getShipPosition: () => ({ q: 0, r: 0 }),
        criticals: { hasCritical: () => 0 }, power: {},
        systems: { getSystemByName: () => null, getSystemListEWBoosted: () => [], getSystemListByName: () => [] }
    };
    W.Weapon = class {};
    W.nebula = undefined;
    W.ew = createEw();
    W.ew.getScannerOutput = (s: Any) => s.scanner; // the scanners are systems this ship has none of
    W.ew.getSavedEwAllowance = () => 0;
    W.ew.checkInELINTDistance = () => true;
    W.ew.getDistruptionEW = () => 0;
    W.ShipTooltip = createShipTooltip();
    W.ShipTooltipInitialOrdersMenu = createShipTooltipInitialOrdersMenu(createShipTooltipMenu());
    W.uiEvents = { relay: (name: string, payload: Any) => relayed.push([name, payload]) };
    W.webglScene = { customEvent: vi.fn((name: string, payload: Any) => { if (name === 'ShipEwChanged') draw(payload.ship); }) }; // as PhaseStrategy.onShipEwChanged
    document.body.innerHTML = '<div id="host"></div>';
    host = document.getElementById('host')!;
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    Object.assign(W, saved);
    document.body.innerHTML = '';
});

describe('the EW box', () => {
    it('has the targets on top and the own numbers under them, DEW first and without buttons', () => {
        entry(me, 'OEW', 2, foe.id);
        entry(me, 'OEW', 5, foe2.id, TURN - 1); // last turn's
        entry(me, 'CCEW', 1);
        draw(me);
        expect(lines()).toEqual(['OEW Primus 2', 'DEW 3', 'CCEW 1']);
        expect(host.querySelectorAll('button').length).toBe(4);
        expect(button('Add DEW')).toBeNull();
    });

    it('− and + move points between a line and DEW, and are off with nothing to move', () => {
        entry(me, 'OEW', 1, foe.id);
        draw(me);
        press('Add OEW on Primus');
        press('Add CCEW');
        expect(lines()).toEqual(['OEW Primus 2', 'DEW 3', 'CCEW 1']);
        press('Remove CCEW');
        expect(lines()).toEqual(['OEW Primus 2', 'DEW 4', 'CCEW 0']);
        expect(button('Remove CCEW').disabled).toBe(true);
        press('Add OEW on Primus', 'contextmenu'); // right-click: all that is left
        expect(lines()).toEqual(['OEW Primus 6', 'DEW 0', 'CCEW 0']);
        expect(button('Add CCEW').disabled).toBe(true);
    });

    it('keeps a target line taken down to 0 in its place, until another ship is selected', () => {
        entry(me, 'OEW', 1, foe.id);
        entry(me, 'OEW', 1, foe2.id);
        draw(me);
        press('Remove OEW on Primus');
        expect(lines()).toEqual(['OEW Primus 0', 'OEW Demos 1', 'DEW 5', 'CCEW 0']);
        press('Add OEW on Primus');
        expect(lines()[0]).toBe('OEW Primus 1');
        press('Remove OEW on Primus');
        draw(elint);
        draw(me);
        expect(lines()).toEqual(['OEW Demos 1', 'DEW 5', 'CCEW 0']);
    });

    it('BDEW is for ELINT ships and off beside other ELINT functions; mine and stealth detection are not listed', () => {
        entry(elint, 'Detect Mines', 1);
        entry(elint, 'Detect Stealth', 1);
        draw(elint);
        expect(lines()).toEqual(['DEW 6', 'CCEW 0', 'BDEW 0']);
        elint.EW = [];
        draw(elint);
        press('Add BDEW');
        expect(lines()).toEqual(['DEW 7', 'CCEW 0', 'BDEW 0.25']);
        elint.EW = [];
        entry(elint, 'DIST', 3, foe.id);
        draw(elint);
        expect(lines()).toEqual(['DIST Primus 1', 'DEW 5', 'CCEW 0', 'BDEW 0']);
        expect(button('Add BDEW').disabled).toBe(true);
        press('Add DIST on Primus');
        expect(lines()[0]).toBe('DIST Primus 2');
    });

    it('only shows the numbers outside Initial Orders, once committed, in a replay and on a ship of another player', () => {
        entry(me, 'OEW', 2, foe.id);
        for (const state of [{ gamephase: 2 }, { gamephase: 3 }, { waiting: true }, { replay: true }]) {
            Object.assign(W.gamedata, { gamephase: 1, waiting: false, replay: false }, state);
            draw(me);
            expect(lines(), JSON.stringify(state)).toEqual(['OEW Primus 2', 'DEW 4', 'CCEW 0']);
            expect(host.querySelector('button'), JSON.stringify(state)).toBeNull();
        }
        Object.assign(W.gamedata, { gamephase: 1, waiting: false, replay: false });
        draw(foe);
        expect(host.querySelector('button')).toBeNull();
    });

    it('is not drawn for fighters or mines, and is for the flight class with an EW pool', () => {
        draw(ship(3, 'Starfuries', { flight: true }));
        expect(lines()).toEqual([]);
        draw(ship(4, 'Mine', { mine: true }));
        expect(lines()).toEqual([]);
        const mapmakers = ship(5, 'Mapmakers', { flight: true, ewCapacity: 3 });
        entry(mapmakers, 'OEW', 1, foe.id);
        draw(mapmakers);
        expect(lines()).toEqual(['OEW Primus 1', 'DEW 2']);
        press('Add OEW on Primus');
        expect(lines()).toEqual(['OEW Primus 2', 'DEW 1']);
    });

    it('hovering a line marks it on the map and lets go of it when the box goes away; a name scrolls there', () => {
        entry(me, 'OEW', 2, foe.id);
        draw(me);
        const name = [...host.querySelectorAll('span')].find((s) => s.textContent === 'Primus')!;
        act(() => { name.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
        act(() => { name.click(); });
        draw(null);
        expect(relayed).toEqual([
            ['EwTargetHighlight', { shipId: 1, targetId: 11, type: 'OEW', active: true }],
            ['ScrollToShip', { shipId: 11 }],
            ['EwTargetHighlight', { shipId: 1, targetId: 11, type: 'OEW', active: false }]
        ]);
    });
});
