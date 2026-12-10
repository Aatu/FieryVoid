/**
 * ts-client-fixes, ew (client must match the server):
 *
 * 1. Minesweeper bonus counted twice at a Mine. ew.getDetectMEW already returns this turn's Detect Mines amount PLUS
 *    ship.minesweeperbonus; computeShotModifiers added minesweeperbonus again. The server (weapon.php calculateHitBase,
 *    `$target instanceof Mine`) takes getEWByType("Detect Mines") + minesweeperbonus once. The flight path (mdew * 2 off
 *    the offensive bonus) is unchanged: no flight carries a minesweeperbonus, so its figure already equals the server's.
 *
 * 2. ELINT disruption (DIST). The server's getOEWTargetNum (ShipClasses.php) counts OEW, JAM and CCEW > 0 rows, and
 *    EW::getDistruptionEW (handlers/EW.php) divides the summed DIST/3 (/4 ConstrainedEW) by it, or returns 0 when there
 *    is none. The client did not count JAM rows and returned the undivided total with no target.
 *
 * As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it was right, as intended where it was wrong,
 * and as the patched legacy (support/legacyFixes/ew.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['shipManager', 'gamedata', 'weaponManager', 'mathlib', 'ew', 'officers', 'AegisSensorPod', 'GromeTargetingArray'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

describe('weaponManager.computeShotModifiers at a Mine: minesweeperbonus once', () => {
    let MDEW = 0; // this turn's Detect Mines amount
    const globals = () => ({
        gamedata: { turn: 3, gamephase: 3 },
        // the real getDetectMEW: amount + minesweeperbonus
        ew: { getDetectMEW: (ship: Any) => MDEW + ship.minesweeperbonus },
        // gated bonuses from the DouglasChanges sync: off (no such system in this game)
        AegisSensorPod: { inGame: false },
        GromeTargetingArray: { inGame: false },
        shipManager: {
            movement: { isRolling: () => false, hasRolled: () => false, hasPivotedForShooting: () => false, hasTurned: () => false, hasGravRotated: () => false },
            criticals: { hasCritical: () => 0 },
            systems: { getSystemByName: () => ({}), getSystem: () => null }
        }
    });
    function worlds() {
        const raw = createLegacyWorld(['client/weaponManager.js'], globals(), true);
        const patched = createLegacyWorld(['client/weaponManager.js'], globals());
        Object.assign(w, globals());
        delete w.officers;
        loadPortedFiles(['client/weaponManager.js'], window);
        return { raw, patched, ts: w as Any };
    }
    const weapon = { id: 1, name: 'Laser', getAmmo: () => null };
    const mine = { id: 5, name: 'mine', mine: true, signature: 1, getHitChangeMod: () => 0 };
    const ship = { id: 6, name: 'lcv', signature: 1, getHitChangeMod: () => 0 };
    const shooter = (bonus: number) => ({ id: 1, name: 'sweeper', osat: true, toHitBonus: 0, minesweeperbonus: bonus });
    const run = (W: Any, s: Any, t: Any, dist: number) => toPlain(outcome(() => W.weaponManager.computeShotModifiers(s, t, weapon, -1, dist, { q: 0, r: 0 })));
    const mineRow = (W: Any, s: Any, dist: number) =>
        (W.weaponManager.computeShotModifiers(s, mine, weapon, -1, dist, { q: 0, r: 0 }).otherDetail.find((d: Any) => d.label === 'Mine Detection') || { value: 0 }).value;

    it('Detect Mines + minesweeperbonus - distance - signature, as the server (raw legacy added the bonus twice)', () => {
        const { raw, patched, ts } = worlds();
        for (const mdew of [0, 1, 3, 6]) {
            for (const bonus of [0, 2, 4]) {
                for (const dist of [0, 1, 3, 8]) {
                    MDEW = mdew;
                    const label = `mdew ${mdew} bonus ${bonus} dist ${dist}`;
                    const server = Math.max(0, (mdew + bonus) - dist - mine.signature); // weapon.php
                    expect(mineRow(ts, shooter(bonus), dist), label).toBe(server);
                    expect(run(patched, shooter(bonus), mine, dist), label).toEqual(run(ts, shooter(bonus), mine, dist));
                    const legacy = Math.max(0, (mdew + 2 * bonus) - dist - mine.signature);
                    expect(mineRow(raw, shooter(bonus), dist), label).toBe(legacy);
                    // not at a mine: no row, as raw legacy
                    expect(run(raw, shooter(bonus), ship, dist), label).toEqual(run(ts, shooter(bonus), ship, dist));
                }
            }
        }
        MDEW = 3;
        expect(mineRow(ts, shooter(4), 2)).toBe(4); // 3 + 4 - 2 - 1
        expect(mineRow(raw, shooter(4), 2)).toBe(8);
    });
});

describe('ew.getDistruptionEW: JAM rows count, and no offensive target means 0', () => {
    let SHIPS: Any[] = [];
    const globals = () => ({
        gamedata: { turn: 3, gamephase: 1, ships: SHIPS, blockedHexes: [] },
        shipManager: {
            isElint: (s: Any) => !!s.elint,
            hasSpecialAbility: (s: Any, a: string) => a === 'ConstrainedEW' && !!s.constrained,
            getShipPosition: () => ({ q: 0, r: 0 })
        },
        mathlib: { getDistanceBetweenShipsInHex: (a: Any, b: Any) => Math.abs(a.x - b.x) }
    });
    function worlds() {
        const raw = createLegacyWorld(['client/ew.js'], globals(), true);
        const patched = createLegacyWorld(['client/ew.js'], globals());
        Object.assign(w, globals());
        delete w.officers;
        loadPortedFiles(['client/ew.js'], window);
        return { raw, patched, ts: w as Any };
    }
    const row = (type: string, amount: number, targetid: number, turn = 3) => ({ type, amount, targetid, turn });
    const dist = (W: Any, s: Any) => toPlain(outcome(() => W.ew.getDistruptionEW(s)));

    /** EW::getDistruptionEW: sum of DIST/3 (/4 ConstrainedEW) from each ELINT within 30 hexes, over getOEWTargetNum, 0 with none. */
    const server = (s: Any) => {
        let amount = 0;
        for (const e of SHIPS) {
            if (e === s || !e.elint || Math.abs(e.x - s.x) > 30) continue;
            const d = (e.EW.find((r: Any) => r.turn === 3 && r.type === 'DIST' && r.targetid === s.id) || { amount: 0 }).amount;
            amount += d / (e.constrained ? 4 : 3);
        }
        const num = s.EW.filter((r: Any) => r.turn === 3 && (r.type === 'OEW' || r.type === 'JAM' || (r.type === 'CCEW' && r.amount > 0))).length;
        return num > 0 ? amount / num : 0;
    };

    it('equals the server for every mix of OEW / JAM / CCEW / DEW rows (raw legacy: JAM not counted, undivided total with no target)', () => {
        const rowSets: Any[][] = [
            [], [row('DEW', 4, 1)], [row('OEW', 3, 9)], [row('JAM', 2, 9)], [row('JAM', 2, 9), row('JAM', 1, 8)],
            [row('OEW', 3, 9), row('JAM', 2, 8)], [row('CCEW', 0, 0)], [row('CCEW', 2, 0)], [row('CCEW', 2, 0), row('JAM', 1, 9)],
            [row('OEW', 3, 9, 2), row('JAM', 2, 9, 2)], [row('OEW', 3, 9), row('OEW', 2, 8), row('SOEW', 1, 8)]
        ];
        let differed = 0;
        for (const rows of rowSets) {
            for (const [d1, d2, constrained, x2] of [[0, 0, false, 5], [3, 0, false, 5], [3, 4, false, 5], [6, 4, true, 5], [3, 3, false, 40]] as [number, number, boolean, number][]) {
                const target = { id: 1, name: 't', x: 0, EW: rows };
                const e1 = { id: 2, name: 'e1', x: 10, elint: true, EW: [row('DIST', d1, 1)] };
                const e2 = { id: 3, name: 'e2', x: x2, elint: true, constrained, EW: [row('DIST', d2, 1)] };
                SHIPS = [target, e1, e2];
                const { raw, patched, ts } = worlds();
                const label = `${JSON.stringify(rows)} dist ${d1}/${d2} ${constrained} x2 ${x2}`;
                const got = dist(ts, target);
                expect(got, label).toEqual(toPlain(outcome(() => server(target))));
                expect(dist(patched, target), label).toEqual(got);
                const hasJam = rows.some((r) => r.type === 'JAM' && r.turn === 3);
                const legacy = dist(raw, target);
                if (!hasJam && server(target) !== 0 || legacy === got) expect(legacy, label).toEqual(got);
                else differed++;
            }
        }
        expect(differed).toBeGreaterThan(0);
        // the intended numbers: 6 DIST from one ELINT = 2, over OEW + JAM = 1; with no offensive row, 0 (raw legacy: 2)
        SHIPS = [{ id: 1, name: 't', x: 0, EW: [row('OEW', 3, 9), row('JAM', 2, 8)] }, { id: 2, name: 'e', x: 5, elint: true, EW: [row('DIST', 6, 1)] }];
        let { raw, ts } = worlds();
        expect(ts.ew.getDistruptionEW(SHIPS[0])).toBe(1);
        expect(raw.ew.getDistruptionEW(SHIPS[0])).toBe(2);
        SHIPS = [{ id: 1, name: 't', x: 0, EW: [row('DEW', 3, 1)] }, { id: 2, name: 'e', x: 5, elint: true, EW: [row('DIST', 6, 1)] }];
        ({ raw, ts } = worlds());
        expect(ts.ew.getDistruptionEW(SHIPS[0])).toBe(0);
        expect(raw.ew.getDistruptionEW(SHIPS[0])).toBe(2);
    });
});

/**
 * 3. Minesweeping flights (user ruling 2026-12-03). A flight's Detect Mines EW comes off its offensive bonus: 2 OB per
 *    point, but only 1 for a flight marked `minesweeper` (Minesweeping Shuttles, the Minesweeper Conversion). The server
 *    (weapon.php calculateHitBase, $mdewCost) was changed with the client; both take the RAW Detect Mines amount
 *    (getEWByType), so computeOEW strips the minesweeperbonus getDetectMEW adds (no flight carries one today).
 *    Raw legacy took 2 per point from every flight.
 */
describe('weaponManager.computeOEW: a minesweeping flight pays 1 OB per Detect Mines point', () => {
    let MDEW = 0;
    const globals = () => ({
        gamedata: { turn: 3, gamephase: 3, blockedHexes: [] },
        ew: { getDetectMEW: (ship: Any) => MDEW + ship.minesweeperbonus },
        shipManager: { criticals: { hasCritical: (_s: Any, c: string) => (c === 'tmpsensordown' ? CRIT : 0) } }
    });
    let CRIT = 0;
    function worlds() {
        const raw = createLegacyWorld(['client/weaponManager.js'], globals(), true);
        const patched = createLegacyWorld(['client/weaponManager.js'], globals());
        Object.assign(w, globals());
        delete w.officers;
        loadPortedFiles(['client/weaponManager.js'], window);
        return { raw, patched, ts: w as Any };
    }
    const weapon = { id: 1, name: 'Gun', useOEW: false, ballistic: false };
    const target = { id: 9, name: 't' };
    const flight = (ob: number, minesweeper: boolean, bonus = 0) =>
        ({ id: 1, name: 'f', flight: true, offensivebonus: ob, minesweeper, minesweeperbonus: bonus, systems: { 1: { id: 1, name: 'fighter' } } });
    const oew = (W: Any, s: Any): Any => toPlain(outcome(() => W.weaponManager.computeOEW(s, target, weapon, { q: 0, r: 0 }, 0)));
    /** Weapon::calculateHitBase's flight path: OB - crits - Detect Mines * (1 minesweeper, else 2), floored at 0. */
    const server = (ob: number, ms: boolean) => Math.max(0, ob - CRIT - MDEW * (ms ? 1 : 2));

    it('equals the server for minesweepers and ordinary flights (raw legacy: x2 for both)', () => {
        const { raw, patched, ts } = worlds();
        let differed = 0;
        for (const ob of [0, 2, 4, 7]) for (const ms of [false, true]) for (const mdew of [0, 1, 2, 4]) for (const crit of [0, 1]) {
            MDEW = mdew; CRIT = crit;
            const label = `ob ${ob} ms ${ms} mdew ${mdew} crit ${crit}`;
            const got = oew(ts, flight(ob, ms));
            expect(got, label).toEqual({ ok: { oew: server(ob, ms), soew: 0, coatingLock: false } });
            expect(oew(patched, flight(ob, ms)), label).toEqual(got);
            const legacy = oew(raw, flight(ob, ms));
            if (!ms) expect(legacy, label).toEqual(got);
            else { expect(legacy.ok.oew, label).toBe(Math.max(0, ob - crit - mdew * 2)); if (legacy.ok.oew !== got.ok.oew) differed++; }
        }
        expect(differed).toBeGreaterThan(0);
        // the raw amount: a minesweeperbonus on the flight (none today) does not count, as the server's getEWByType
        MDEW = 2; CRIT = 0;
        expect(ts.weaponManager.computeOEW(flight(4, true, 3), target, weapon, { q: 0, r: 0 }, 0).oew).toBe(2);
        expect(ts.weaponManager.computeOEW(flight(4, false, 3), target, weapon, { q: 0, r: 0 }, 0).oew).toBe(0);
        expect(patched.weaponManager.computeOEW(flight(4, true, 3), target, weapon, { q: 0, r: 0 }, 0).oew).toBe(2);
        // a Minesweeping Shuttle (OB 4) with 2 Detect Mines keeps 2; raw legacy left it 0
        expect(raw.weaponManager.computeOEW(flight(4, true), target, weapon, { q: 0, r: 0 }, 0).oew).toBe(0);
    });
});
