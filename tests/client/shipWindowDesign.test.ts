/**
 * The ship windows' design of 2026-12-23, as rules: what the icons, headers, tabs and stats must say. (How everything is
 * drawn is recorded in the react*.compare tests.)
 */
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isRamming, rammingDamage } from '../../source/public/client-ts/UI/reactJs/helpers/ramming';
import LegendPanel from '../../source/public/client-ts/UI/reactJs/shipWindow/LegendPanel';
import ShipSection from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipSection';
import { ManoeuvreStats } from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipNotesPanel';
import ShipWindow from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindow';
import SystemIcon from '../../source/public/client-ts/UI/reactJs/system/SystemIcon';
import { click, runComponent } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const no = () => false;
const RAM = { id: 9, name: 'RammingAttack', location: 0, weapon: true, maxhealth: 1, data: { Damage: '74-295' } };

/** `manager`, with every method it lacks answering null. */
const quiet = (manager: Any) => new Proxy(manager, { get: (m, key) => (key in m ? m[key] : () => null) });

/** Managers that answer "nothing special"; `damage` by system id. */
function world(damage: Record<number, number> = {}, over: Any = {}) {
    return {
        gamedata: { gamephase: 1, turn: 1, isTerrain: no, isPlayerInGame: () => true, isMyorMyTeamShip: () => true, getPlayerTeam: () => 1, getShip: (id: number) => ({ id, name: `Ship ${id}` }) },
        damageManager: { getDamage: (_s: Any, sys: Any) => damage[sys.id] ?? 0 },
        shipManager: quiet({
            isDetected: () => true, isDockingRider: no, hasSpecialAbility: no, getSpecialAbilityStealth: no, shouldBeHidden: no,
            getTurnDeployed: () => 1, getArrivalIniPenalty: () => 0, isAdrift: no, isDestroyed: no, isJumping: no, isJumpingToHyperspace: no,
            movement: quiet({ isRolled: no }),
            power: { isOffline: no, isBoosted: no, isOverloading: no },
            criticals: { hasCriticals: no, hasCriticalsIcon: (sys: Any) => Boolean(sys.crit), hasOnlyCritical: no, hasCritical: () => 0 },
            systems: {
                initializeSystem: (s: Any) => s, isDestroyed: (_s: Any, sys: Any) => (damage[sys.id] ?? 0) >= sys.maxhealth, hasBorderHighlight: () => null,
                getArmour: () => 4, getOutput: () => 5, getSystemByName: () => null
            }
        }),
        weaponManager: {
            isLoaded: (w: Any) => w.loaded !== false, isLoadedAlternate: no, isSelectedWeapon: no, hasFiringOrder: (_s: Any, w: Any) => w.firing, isInterceptOnly: no,
            hasMeteorDefence: no, getCalledShotInfo: (_s: Any, w: Any) => w.called ?? null, getWeaponCurrentLoading: () => 2
        },
        ew: { getDefensiveEW: () => 6, getCCEW: () => 0, getDistruptionEW: () => 0, getBDEW: () => 0, getDetectSEW: () => 0, getDetectMEW: () => 0, getSavedEwAllowance: () => 0, hasElintModules: no },
        officers: undefined, systemEnhancements: undefined, emStorm: undefined, webglScene: undefined, battleDamage: undefined,
        ...over
    };
}

const render = (component: Any, props: Any, globals: Any = world(), steps: Any[] = []) =>
    runComponent(component, { label: 'design', setup: () => ({ props, globals }), steps });
const domOf = (run: Any, i = 0) => JSON.stringify(run.snapshots[i].dom);

const weapon = (over: Any = {}) => ({ id: 1, name: 'laser', weapon: true, maxhealth: 6, loadingtime: 3, normalload: 0, location: 1, ...over });
const icon = (system: Any, damage = {}, props: Any = {}) => domOf(render(SystemIcon, { ship: { id: 1 }, system, ...props }, world(damage)));

afterEach(() => vi.restoreAllMocks());

describe('ramming', () => {
    it('is found by name, and its damage read from the system data', () => {
        expect(isRamming(RAM as Any)).toBe(true);
        expect(isRamming(weapon() as Any)).toBe(false);
        expect(rammingDamage([weapon(), RAM] as Any)).toBe('74-295');
        expect(rammingDamage({ 9: RAM } as Any)).toBe('74-295');
        for (const none of [undefined, null, [], [weapon()], [{ ...RAM, data: undefined }], [{ ...RAM, data: { Damage: '' } }]]) expect(rammingDamage(none as Any)).toBeNull();
    });

    it('is a line in Ship Stats, only for a unit that can ram', () => {
        const ship = { id: 1, forwardDefense: 14, sideDefense: 16, turncost: 1, turndelaycost: 1, systems: [RAM] };
        expect(domOf(render(ManoeuvreStats, { ship, bare: true }))).toContain('Ramming damage');
        expect(domOf(render(ManoeuvreStats, { ship: { ...ship, systems: [] }, bare: true }))).not.toContain('Ramming');
    });
});

describe('the system icon', () => {
    it('has no bar when healthy, a yellow one for damage and a full red one for a critical', () => {
        expect(icon(weapon())).not.toContain('linear-gradient');
        expect(icon(weapon(), { 1: 3 })).toContain('#ffc83d 50%');
        expect(icon(weapon({ crit: true }))).toContain('#ff2d20 100%');
    });

    it('has neither bar nor number when destroyed', () => {
        const dead = icon(weapon(), { 1: 6 });
        expect(dead).toContain('grayscale(1)');
        expect(dead).not.toContain('linear-gradient');
        expect(dead).not.toContain('/3');
    });

    it('shows a loading weapon dark with an orange number, but not a firing one', () => {
        expect(icon(weapon({ loaded: false }))).toContain('#ffb52e');
        expect(icon(weapon({ loaded: false, firing: true }))).not.toContain('#ffb52e');
    });

    it('hides the crosshair of a called shot, whose glow says it', () => {
        const called = icon(weapon({ firing: true, called: {} }));
        expect(called).toContain('#ff3399');
        expect(called).toContain('display:none');
    });

    it('has no black square over a fighter\'s picture', () => {
        expect(icon(weapon(), {}, { fighter: true, noSquare: true })).toContain('background-color:transparent');
        expect(icon(weapon(), {}, { seeThroughSquare: true })).toMatch(/background-color:rgba\(0,\s*0,\s*0,\s*0\.65\)/);
        expect(icon(weapon())).toContain('background-color:black');
    });
});

describe('a section\'s header', () => {
    const structure = { id: 5, name: 'structure', maxhealth: 100, location: 1 };
    const header = (damage: number) => domOf(render(ShipSection, { ship: { id: 1 }, systems: [structure], location: 1 }, world({ 5: damage })));

    it('is yellow however little is left, and red only when destroyed', () => {
        expect(header(0)).not.toContain('#7d5a10');
        for (const damage of [1, 78, 99]) {
            expect(header(damage)).toContain('#7d5a10');
            expect(header(damage)).not.toContain('DESTROYED');
        }
        expect(header(100)).toContain('DESTROYED');
        expect(header(120)).toContain('DESTROYED');
    });
});

describe('the ship window', () => {
    const ship = {
        id: 1, userid: 1, team: 1, name: 'Agrippa', shipClass: 'Omega', imagePath: 'img/ships/omega.png', enhancementTooltip: '', notes: '', EW: [], movement: [],
        shipSizeClass: 3, forwardDefense: 14, sideDefense: 16, turncost: 1, turndelaycost: 1,
        systems: [{ id: 5, name: 'structure', maxhealth: 60, location: 0 }, weapon({ iconPath: 'laser.png' }), { ...RAM, iconPath: 'ram.png' }]
    };
    const tab = (label: string) => (c: HTMLElement) => click(Array.from(c.querySelectorAll('div')).find((d) => d.textContent === label && d.childElementCount === 0) as HTMLElement);
    const press = (target: (c: HTMLElement) => Element) => (c: HTMLElement) => { target(c).dispatchEvent(new Event('pointerdown', { bubbles: true })); };

    it('leaves the ramming icon out', () => {
        const dom = domOf(render(ShipWindow, { ship }));
        expect(dom).toContain('laser.png');
        expect(dom).not.toContain('ram.png');
    });

    it('keeps the EW tab open while the map is clicked; a press elsewhere in the window closes it', () => {
        const run = render(ShipWindow, { ship }, world(), [
            { label: 'open', run: tab('EW') },
            { label: 'map', run: press(() => document.body) },
            { label: 'window', run: press((c) => c.querySelector('.shipwindow-grab-slop') as Element) }
        ]);
        expect([1, 2, 3].map((i) => domOf(run, i).includes('"DEW"'))).toEqual([true, true, false]);
    });

    it('closes the Legend on a press outside the window', () => {
        const run = render(ShipWindow, { ship }, world(), [{ label: 'open', run: tab('Legend') }, { label: 'map', run: press(() => document.body) }]);
        expect([0, 1, 2].map((i) => domOf(run, i).includes('Meteor defence'))).toEqual([false, true, false]);
    });

    it('explains every state in the Legend', () => {
        const dom = domOf(render(LegendPanel, {}));
        for (const label of ['Healthy', 'Damaged', 'Critical', 'Destroyed', 'Loading', 'Firing', 'Called shot', 'Intercepting', 'Boosted', 'Switched off', 'Docked Orbital']) {
            expect(dom).toContain(`"${label}"`);
        }
    });
});
