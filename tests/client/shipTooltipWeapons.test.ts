/**
 * The weapon strip beside the pinned ship card (client-ts/UI/shipTooltipWeapons.ts), user 2026-12-20:
 * - a FLIGHT's guns are shown too: every live craft's, one icon each (a flight of six shows its gun six times), the
 *   same gun of every craft side by side; a click fires (or withdraws) that one gun;
 * - a ramming attack is left out (too rare to clutter the strip), unless it already rams the unit;
 * - a MAGAZINE (Ballistic Torpedo, user 2026-12-22): one icon per shot held, each shot fired, withdrawn or moved alone;
 * - a right click opens the weapon's system menu (firing modes) through the ship window's SystemClicked.
 * The game rules the strip reads (arc, range, hit chance...) are stubbed: these tests pin the strip's own logic.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openWeaponMenu, renderWeaponStrip, stripWeapons, toggleStripShot, toggleStripWeapon } from '../../source/public/client-ts/UI/shipTooltipWeapons';
import { loadJQuery } from './support/pageGlobals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const w = window as Any;
const KEYS = ['gamedata', 'shipManager', 'weaponManager', 'webglScene', 'uiEvents', 'nebula', 'AssetManager'];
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
    it('every live craft\'s guns, one entry each, the same gun of every craft together; destroyed and dropped-out craft left out', () => {
        const a = craft(gun('Cannon'), gun('Missile')), b = craft(gun('Cannon'), gun('Missile')), c = craft(gun('Cannon'));
        const dead = { ...craft(gun('Cannon')), dead: true };
        const gone = { ...craft(gun('Cannon')), gone: true };
        const list = stripWeapons(flight(a, dead, b, gone, c) as Any, target as Any);
        expect(list.map((e) => e.weapon)).toEqual([a.systems[0], b.systems[0], c.systems[0], a.systems[1], b.systems[1]]);
        expect(list.every((e) => e.chance === 40)).toBe(true);
    });

    it('a flight is not asked whether it is "disabled" (as targetShip; the real check fails on a flight)', () => {
        expect(stripWeapons(flight(craft(gun('Gun'))) as Any, target as Any)).toHaveLength(1);
        expect(w.shipManager.isDisabled).not.toHaveBeenCalled();
    });

    it('craft kept id-keyed are read too', () => {
        const f = { id: 1, flight: true, systems: { 7: craft(gun('Gun')), 8: craft(gun('Gun')) } };
        expect(stripWeapons(f as Any, target as Any)).toHaveLength(2);
    });

    it('each gun its own order state', () => {
        const list = stripWeapons(flight(craft(ordered(gun('Gun'), 99)), craft(ordered(gun('Gun'), 5)), craft(gun('Gun'))) as Any, target as Any);
        expect(list.map((e) => [e.firing, e.elsewhere])).toEqual([[true, false], [false, true], [false, false]]);
    });

    it('a ship keeps one entry per weapon', () => {
        const ship = { id: 2, systems: [gun('Laser'), gun('Laser'), { id: 50, name: 'reactor' }] };
        expect(stripWeapons(ship as Any, target as Any)).toHaveLength(2);
    });
});

describe('ramming attacks', () => {
    it('are left out, ship or flight', () => {
        const ram = () => gun('Ramming Attack', { isRammingAttack: true });
        expect(stripWeapons(flight(craft(gun('Gun'), ram()), craft(gun('Gun'), ram())) as Any, target as Any).map((e) => e.weapon.displayName))
            .toEqual(['Gun', 'Gun']);
        expect(stripWeapons({ id: 2, systems: [gun('Laser'), ram()] } as Any, target as Any)).toHaveLength(1);
    });

    it('stay when one already rams this unit, so it can be withdrawn here', () => {
        const ramming = ordered(gun('Ramming Attack', { isRammingAttack: true }), 99);
        const list = stripWeapons({ id: 2, systems: [ramming, gun('Ramming Attack', { isRammingAttack: true })] } as Any, target as Any);
        expect(list.map((e) => [e.weapon, e.firing])).toEqual([[ramming, true]]);
    });
});

describe('toggleStripWeapon on a flight', () => {
    it('declares that one craft\'s gun at the unit, and puts the player\'s own selection back', () => {
        const f = flight(craft(gun('Gun')), craft(gun('Gun')));
        const own = gun('Other');
        w.gamedata.selectedSystems.push(own);
        const [first, second] = stripWeapons(f as Any, target as Any);
        toggleStripWeapon(f as Any, target as Any, first!.weapon);
        expect([first!.weapon.fireOrders.length, second!.weapon.fireOrders.length]).toEqual([1, 0]);
        expect(w.gamedata.selectedSystems).toEqual([own]);
    });

    it('a click on a gun firing at the unit withdraws its order', () => {
        const f = flight(craft(ordered(gun('Gun'), 99)), craft(ordered(gun('Gun'), 99)));
        const [first, second] = stripWeapons(f as Any, target as Any);
        toggleStripWeapon(f as Any, target as Any, first!.weapon);
        expect([first!.weapon.fireOrders.length, second!.weapon.fireOrders.length]).toEqual([0, 1]);
        expect(w.weaponManager.targetShip).not.toHaveBeenCalled();
    });
});

describe('a magazine (shotsHeld: the Ballistic Torpedo)', () => {
    const other = { id: 5 };
    const launcher = (held: number, ...targets: number[]) => {
        const weapon = gun('Ballistic Torpedo', { canSplitShots: true, ballistic: true, shotsHeld: () => held });
        for (const t of targets) ordered(weapon, t);
        return weapon;
    };
    const ship = (...systems: Any[]) => ({ id: 2, systems });
    /** H: fired here, o: not fired, E: fired elsewhere. */
    const states = (s: Any, t: Any = target) => stripWeapons(s, t).map((e) => (e.firing ? 'H' : e.elsewhere ? 'E' : 'o')).join('');

    beforeEach(() => {
        w.gamedata.gamephase = 1;
        w.gamedata.getShip = (id: number) => (id === 5 ? other : target);
        w.weaponManager.unSelectWeapon = vi.fn((_s: Any, x: Any) => { w.gamedata.selectedSystems = w.gamedata.selectedSystems.filter((y: Any) => y !== x); });
        // one order per declaration, and the weapon stays selected while it has shots left, as targetShip does
        w.weaponManager.targetShip = vi.fn((_s: Any, t: Any) => { for (const x of w.gamedata.selectedSystems) ordered(x, t.id); });
        w.weaponManager.removeFiringOrderMulti = vi.fn((_s: Any, x: Any, t: Any) => {
            x.fireOrders.splice(x.fireOrders.map((o: Any) => o.targetid).lastIndexOf(t.id), 1);
        });
    });

    it('one entry per shot held: fired here first, then unfired, then fired elsewhere', () => {
        expect(states(ship(launcher(6)))).toBe('oooooo');
        expect(states(ship(launcher(2)))).toBe('oo');
        expect(states(ship(launcher(6, 99, 5, 99)))).toBe('HHoooE');
        expect(states(ship(launcher(6, 99, 5, 99)), other)).toBe('HoooEE');
        expect(states(ship(launcher(3, 5, 5, 5)))).toBe('EEE');
        expect(stripWeapons(ship(launcher(2)) as Any, target as Any).map((e) => [e.shot, e.shots])).toEqual([[0, 2], [1, 2]]);
    });

    it('orders of an earlier turn do not count', () => {
        const weapon = launcher(6);
        weapon.fireOrders.push({ turn: TURN - 1, targetid: 99, type: 'ballistic' });
        expect(states(ship(weapon))).toBe('oooooo');
    });

    it('a click fires one shot, withdraws one, or moves one here from its other target', () => {
        const s = ship(launcher(4, 5));
        const click = (i: number) => toggleStripShot(s as Any, target as Any, stripWeapons(s as Any, target as Any)[i]!);
        expect(states(s)).toBe('oooE');
        click(0);
        expect(states(s)).toBe('HooE');
        click(3);
        expect(states(s)).toBe('HHoo');
        click(1);
        expect(states(s)).toBe('Hooo');
    });

    it('shows one hit chance, under the last of its icons; other weapons keep their own', () => {
        loadJQuery();
        w.AssetManager = { getSmartImagePath: (path: string) => path };
        const strip = renderWeaponStrip(ship(launcher(6, 99), gun('Laser', { ballistic: true })) as Any, target as Any, () => {})![0]!;
        const magazine = strip.querySelector('.fv-shipcard__magazine')!;
        expect(magazine.querySelectorAll('.fv-shipcard__weapon').length).toBe(6);
        expect(magazine.querySelectorAll('.fv-shipcard__weaponhit').length).toBe(1);
        expect(magazine.lastElementChild!.className).toBe('fv-shipcard__weaponhit fv-shipcard__weaponhit--firing');
        expect(strip.querySelectorAll(':scope > .fv-shipcard__weapon > .fv-shipcard__weaponhit').length).toBe(1);
        const nine = renderWeaponStrip(ship(launcher(9)) as Any, target as Any, () => {})![0]!;
        expect([...nine.querySelectorAll('.fv-shipcard__magazine')].map((m) => m.querySelectorAll('.fv-shipcard__weaponhit').length)).toEqual([0, 1]);
    });

    it('is left selected only when the player had selected it', () => {
        const weapon = launcher(4), own = gun('Other');
        const s = ship(weapon);
        w.gamedata.selectedSystems = [own];
        toggleStripShot(s as Any, target as Any, stripWeapons(s as Any, target as Any)[0]!);
        expect(w.gamedata.selectedSystems).toEqual([own]);
        w.gamedata.selectedSystems = [weapon];
        toggleStripShot(s as Any, target as Any, stripWeapons(s as Any, target as Any)[1]!);
        expect(w.gamedata.selectedSystems).toEqual([weapon]);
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
