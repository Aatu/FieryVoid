/**
 * ts-client-fixes, weapon selection: selectWeapon passed the global window.alert as checkConflictingFireOrder's `alert`
 * flag (now `true`, the same truthiness: the conflict is still reported); a flight-only loop in selectWeapon tested
 * `i < ship.systems.systems` (undefined, so it never ran) and is gone; targetingShipTooltip asked getShipHittingSide
 * about a pod's host before checking the host exists (it threw on a missing host). As the other fixes.* tests: the TS
 * answers as the UNPATCHED legacy where it worked, as intended where it was wrong, and as the patched legacy
 * (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['shipManager', 'gamedata', 'weaponManager', 'mathlib', 'webglScene', 'confirm', '$', 'jQuery', 'nebula'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } document.body.innerHTML = ''; });

let HOST: Any = null; // what gamedata.getShip answers for the pod's host
let ORDERED: Any[] = []; // systems with a firing order

const globals = () => {
    const events: Any[] = [];
    const errors: string[] = [];
    return {
        $: jq, jQuery: jq,
        alert: function alert() { /* the page's window.alert: only ever passed as a truthy flag */ },
        events, errors,
        gamedata: { turn: 3, gamephase: 3, selectedSystems: [] as Any[], blockedHexes: [], getShip: () => HOST, isMyOrTeamOneShip: () => false, isMyorMyTeamShip: () => false },
        shipManager: {
            power: { isOffline: () => false },
            systems: {
                isDestroyed: () => false,
                getFighterBySystem: (ship: Any, id: Any) => ship.systems.find((f: Any) => f.systems.some((s: Any) => s.id == id))
            },
            movement: { isJumpFireForbidden: () => false, isRolled: () => false },
            isDockingRider: () => false,
            isTargetable: () => true,
            getShipHeadingAngle: () => 0,
            getShipPosition: () => ({ q: 0, r: 0, equals: () => false })
        },
        mathlib: { getCompassHeadingOfShip: () => 0, addToDirection: (a: number, b: number) => (a + b) % 360, isInArc: (h: number, s: number, e: number) => s <= h && h <= e },
        webglScene: { customEvent: (name: string) => { events.push(name); } },
        confirm: { error: (text: string) => { errors.push(text); } }
    };
};

function worlds() {
    const raw = createLegacyWorld(['client/weaponManager.js'], globals(), true);
    const patched = createLegacyWorld(['client/weaponManager.js'], globals());
    const { alert: _alert, ...own } = globals(); // the TS world IS the window: its alert is jsdom's
    Object.assign(w, own);
    delete w.nebula;
    loadPortedFiles(['client/weaponManager.js'], window);
    const all = { raw, patched, ts: w as Any };
    for (const W of Object.values(all)) {
        Object.assign(W.weaponManager, {
            isLoaded: () => true,
            hasMeteorDefence: () => false,
            hasFiringOrder: (_ship: Any, system: Any) => ORDERED.includes(system),
            attachHitChanceTooltipDelegation: () => undefined,
            isOnWeaponArc: () => true,
            checkIsInRange: () => true,
            getLinkedFiringBlock: () => null,
            canWeaponCall: () => false,
            isTargetInGrapplingClawBlindSpot: () => false,
            getFiringHex: () => ({ q: 0, r: 0 }),
            calculateHitChange: () => 55,
            buildHitChanceTooltipText: () => ''
        });
    }
    return all;
}

const weapon = (id: number, extra: Any = {}) => ({ id, weapon: true, displayName: 'Gun ' + id, name: 'Gun', firingMode: 1, firingModes: { 1: 'Standard' }, ballistic: false, fireOrders: [], ...extra });

describe('weaponManager.selectWeapon', () => {
    const select = (W: Any, ship: Any, wpn: Any) => {
        W.gamedata.selectedSystems = [];
        W.events.length = 0; W.errors.length = 0;
        const result = outcome(() => W.weaponManager.selectWeapon(ship, wpn));
        return { result, selected: W.gamedata.selectedSystems.map((s: Any) => (s && s.id) ?? s), events: [...W.events], errors: [...W.errors] };
    };

    it('a conflicting exclusive weapon is still refused with its message (true instead of window.alert); others select as raw legacy', () => {
        const all = worlds();
        const a = weapon(1, { exclusive: true }), b = weapon(2, { exclusive: true }), c = weapon(3, { ballistic: true }); // guns block guns, not missiles
        const ship = { id: 5, flight: false, shipSizeClass: 3, systems: [a, b, c] };
        for (const ordered of [[], [a], [c]]) {
            ORDERED = ordered;
            for (const wpn of [a, b, c]) {
                const got = select(all.ts, ship, wpn);
                expect(select(all.patched, ship, wpn)).toEqual(got);
                expect(select(all.raw, ship, wpn)).toEqual(got);
            }
        }
        ORDERED = [a];
        expect(select(all.ts, ship, b)).toEqual({ result: outcome(() => undefined), selected: [], events: [], errors: ['You cannot fire <b>Gun 2</b> and <b>Gun 1</b> together!'] });
        expect(select(all.ts, ship, c).selected).toEqual([3]);
        ORDERED = [];
    });

    it('a flight selects as raw legacy; the dead loop is gone (raw legacy: it ran, and threw, only if ship.systems.systems were set)', () => {
        const all = worlds();
        const make = () => {
            const gun = weapon(11);
            const flight: Any = { id: 6, flight: true, shipSizeClass: -1, systems: [{ id: 10, systems: [gun] }] };
            return { flight, gun };
        };
        for (const W of Object.values(all)) {
            const { flight, gun } = make();
            expect(select(W, flight, gun)).toEqual({ result: outcome(() => undefined), selected: [11], events: ['WeaponSelected', 'SystemDataChanged'], errors: [] });
        }
        const odd = (W: Any) => { const { flight, gun } = make(); flight.systems.systems = 1; return select(W, flight, gun); };
        const got = odd(all.ts);
        expect(odd(all.patched)).toEqual(got);
        expect(got.selected).toEqual([11]);
        expect(odd(all.raw).result).toHaveProperty('threw');
    });
});

describe('weaponManager.targetingShipTooltip: a pod attached to a host', () => {
    const tooltip = (W: Any, host: Any, location: number) => {
        HOST = host;
        document.body.innerHTML = '<div class="box"><div class="targeting"></div></div>';
        W.gamedata.selectedSystems = [weapon(1)];
        const shooter = { id: 1, flight: false, shipSizeClass: 3 };
        const pod: Any = { id: 2, flight: false, shipSizeClass: 1, Huge: 0, attached: { 7: String(location) }, outerSections: [] };
        const result = outcome(() => W.weaponManager.targetingShipTooltip(shooter, pod, jq('.box')[0]));
        return { result: toPlain(result), html: jq('.targeting').text() };
    };
    const host = { id: 7, outerSections: [{ loc: 1, min: 300, max: 360 }, { loc: 2, min: 0, max: 60 }] };

    it('with the host present: as raw legacy (a pod on a side facing the shooter can be targeted, one on another side not)', () => {
        const all = worlds();
        for (const location of [1, 2, 0]) {
            const got = tooltip(all.ts, host, location);
            expect(tooltip(all.patched, host, location), String(location)).toEqual(got);
            expect(tooltip(all.raw, host, location), String(location)).toEqual(got);
        }
        expect(tooltip(all.ts, host, 1).html).toContain('Cannot Target');
        expect(tooltip(all.ts, host, 2).html).not.toContain('Cannot Target');
    });

    it('with no host to be found: no longer throws (raw legacy: getShipHittingSide(null) threw)', () => {
        const all = worlds();
        const got = tooltip(all.ts, null, 2);
        expect(tooltip(all.patched, null, 2)).toEqual(got);
        expect(got.result).toEqual(toPlain(outcome(() => undefined)));
        expect(got.html).not.toContain('Cannot Target');
        expect(tooltip(all.raw, null, 2).result).toHaveProperty('threw');
    });
});
