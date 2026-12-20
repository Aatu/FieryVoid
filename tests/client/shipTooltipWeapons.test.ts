/**
 * The weapon strip beside the pinned ship card (client-ts/UI/shipTooltipWeapons.ts), user 2026-12-20:
 * - a FLIGHT's guns are shown too: one entry per kind of gun, standing for that gun on every craft that can fire it,
 *   and a click declares (or withdraws) them all;
 * - a right click opens the weapon's system menu (firing modes) through the ship window's SystemClicked.
 * The game rules the strip reads (arc, range, hit chance...) are stubbed: these tests pin the strip's own logic.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openWeaponMenu, stripWeapons, toggleStripWeapon } from '../../source/public/client-ts/UI/shipTooltipWeapons';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const w = window as Any;
const KEYS = ['gamedata', 'shipManager', 'weaponManager', 'webglScene', 'uiEvents', 'nebula'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

const TURN = 3;
let nextId = 1;
const gun = (displayName: string, extra: Any = {}) => ({ id: nextId++, weapon: true, displayName, fireControl: [0, 0, 0], fireOrders: [] as Any[], ...extra });
const ordered = (weapon: Any, targetid: number) => { weapon.fireOrders.push({ turn: TURN, targetid, type: 'normal' }); return weapon; };

beforeEach(() => {
    nextId = 1;
    w.gamedata = {
        gamephase: 3, turn: TURN, blockedHexes: [], selectedSystems: [] as Any[],
        isMyShip: (s: Any) => s.mine === undefined, isMyOrTeamOneShip: () => false, shipStatusChanged: vi.fn()
    };
    w.shipManager = {
        isDestroyed: () => false,
        isDisabled: vi.fn((s: Any) => { if (s.flight) throw new Error('isDisabled asked of a flight'); return false; }), // the real one fails on a flight
        isTargetable: () => true, isDockingRider: () => false, getShipPosition: () => ({ q: 0, r: 0 }),
        movement: { isUncontrolled: () => false, isJumpFireForbidden: () => false },
        systems: { isDestroyed: (_s: Any, x: Any) => !!x.dead, initializeSystem: (x: Any) => x },
        power: { isOffline: () => false },
        criticals: { isDisengagedFighter: (f: Any) => !!f.gone }
    };
    w.weaponManager = {
        isHidden: () => false, isLoaded: () => true, isMeteorDefenceOrder: () => false, hasMeteorDefence: () => false,
        checkOutOfAmmo: () => false, isOnWeaponArc: () => true, checkIsInRange: () => true,
        calculateHitChange: () => ({ hitChance: 40 }), stripPairingSuffix: (n: string) => n,
        targetShip: vi.fn((_s: Any, t: Any) => { for (const x of w.gamedata.selectedSystems) ordered(x, t.id); w.gamedata.selectedSystems.length = 0; }),
        removeFiringOrder: vi.fn((_s: Any, x: Any) => { x.fireOrders = []; })
    };
    w.webglScene = { customEvent: vi.fn() };
    w.uiEvents = { relay: vi.fn() };
    delete w.nebula;
});

const target = { id: 99, flight: true };
const craft = (...systems: Any[]) => ({ systems });
const flight = (...crafts: Any[]) => ({ id: 1, flight: true, systems: crafts });

describe('stripWeapons on a flight', () => {
    it('one entry per kind of gun, for every live craft: destroyed and dropped-out craft left out', () => {
        const live = [craft(gun('Uni-Pulse Cannon'), gun('Ramming Attack')), craft(gun('Uni-Pulse Cannon'), gun('Ramming Attack'))];
        const dead = { ...craft(gun('Uni-Pulse Cannon')), dead: true };
        const gone = { ...craft(gun('Uni-Pulse Cannon')), gone: true };
        const list = stripWeapons(flight(live[0], dead, live[1], gone) as Any, target as Any);
        expect(list.map((e) => [e.weapon.displayName, e.weapons.length, e.chance])).toEqual([
            ['Uni-Pulse Cannon', 2, 40], ['Ramming Attack', 2, 40]
        ]);
        expect(list[0]!.weapons).toEqual([live[0]!.systems[0], live[1]!.systems[0]]);
    });

    it('a flight is not asked whether it is "disabled" (as targetShip; the real check fails on a flight)', () => {
        expect(stripWeapons(flight(craft(gun('Gun'))) as Any, target as Any)).toHaveLength(1);
        expect(w.shipManager.isDisabled).not.toHaveBeenCalled();
    });

    it('craft kept id-keyed are read too', () => {
        const f = { id: 1, flight: true, systems: { 7: craft(gun('Gun')), 8: craft(gun('Gun')) } };
        expect(stripWeapons(f as Any, target as Any)[0]!.weapons).toHaveLength(2);
    });

    it('firing when any gun of the kind fires at the unit; elsewhere only when every one is busy at another target', () => {
        const here = stripWeapons(flight(craft(ordered(gun('Gun'), 99)), craft(gun('Gun'))) as Any, target as Any)[0]!;
        expect([here.firing, here.elsewhere]).toEqual([true, false]);
        const mixed = stripWeapons(flight(craft(ordered(gun('Gun'), 5)), craft(gun('Gun'))) as Any, target as Any)[0]!;
        expect([mixed.firing, mixed.elsewhere]).toEqual([false, false]);
        const busy = stripWeapons(flight(craft(ordered(gun('Gun'), 5)), craft(ordered(gun('Gun'), 6))) as Any, target as Any)[0]!;
        expect([busy.firing, busy.elsewhere]).toEqual([false, true]);
    });

    it('a ship keeps one entry per weapon', () => {
        const ship = { id: 2, systems: [gun('Laser'), gun('Laser'), { id: 50, name: 'reactor' }] };
        const list = stripWeapons(ship as Any, target as Any);
        expect(list.map((e) => e.weapons.length)).toEqual([1, 1]);
    });
});

describe('toggleStripWeapon on a flight', () => {
    it('declares every gun of the kind at the unit, and puts the player\'s own selection back', () => {
        const f = flight(craft(gun('Gun')), craft(gun('Gun')), craft(gun('Gun')));
        const own = gun('Other');
        w.gamedata.selectedSystems.push(own);
        const entry = stripWeapons(f as Any, target as Any)[0]!;
        toggleStripWeapon(f as Any, target as Any, entry);
        expect(entry.weapons.map((x: Any) => x.fireOrders.map((o: Any) => o.targetid))).toEqual([[99], [99], [99]]);
        expect(w.gamedata.selectedSystems).toEqual([own]);
    });

    it('a click on a kind firing at the unit withdraws them all', () => {
        const f = flight(craft(ordered(gun('Gun'), 99)), craft(ordered(gun('Gun'), 99)));
        const entry = stripWeapons(f as Any, target as Any)[0]!;
        toggleStripWeapon(f as Any, target as Any, entry);
        expect(w.weaponManager.removeFiringOrder).toHaveBeenCalledTimes(2);
        expect(w.weaponManager.targetShip).not.toHaveBeenCalled();
        expect(entry.weapons.every((x: Any) => x.fireOrders.length === 0)).toBe(true);
    });
});

describe('openWeaponMenu (the right click)', () => {
    it('relays the ship window\'s SystemClicked with the menu, so the firing modes can be chosen', () => {
        const shooter = { id: 2 };
        const weapon = gun('Laser');
        const element = document.createElement('button');
        openWeaponMenu(shooter as Any, weapon as Any, element);
        expect(w.uiEvents.relay).toHaveBeenCalledWith('SystemClicked', { ship: shooter, system: weapon, element, showMenu: true });
    });
});
