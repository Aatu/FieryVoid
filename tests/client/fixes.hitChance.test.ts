/**
 * ts-client-fixes, hit chance: calculateHitChange measured the distance as a toFixed(2) STRING, and Antimatter's special
 * range penalty (`distance + 3*crits`, ReducedRangeAntimatter) then concatenated "8.00" + 3 = "8.003" instead of 11, so a
 * damaged Antimatter weapon showed a better hit chance than the server's (antimatter.php calculateRangePenalty adds 3 per
 * crit to a number). The distance is now a number. As the other fixes.* tests: the TS answers as intended, and as
 * recorded (data/recorded/fixes.hitChance.*.json, recorded while still compared with the patched legacy,
 * support/legacyFixes, and with the UNPATCHED legacy where it worked).
 *
 * The hit-chance helpers around the distance (defence, OEW, jammer, fire control, shot modifiers, EDF) are identical
 * stubs on the weaponManager; calculateRangePenalty, goalToPercent and the out-of-range check run for real.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { outcome, toPlain } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['shipManager', 'gamedata', 'weaponManager', 'mathlib'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

let DIST = 0; // the hex distance every world measures
let CRITS = 0; // ReducedRangeAntimatter crits on the weapon

const globals = () => ({
    gamedata: { turn: 3, gamephase: 3 },
    shipManager: {
        power: { isOverloading: () => false },
        getShipPosition: () => ({ q: 0, r: 0 }),
        criticals: { hasCritical: (_s: Any, name: string) => (name === 'ReducedRangeAntimatter' ? CRITS : 0) }
    },
    mathlib: { getDistanceBetweenShipsInHex: () => DIST }
});

function worlds() {
    Object.assign(w, globals());
    loadPortedFiles(['client/weaponManager.js'], window);
    const all = { ts: w as Any };
    for (const W of Object.values(all)) {
        Object.assign(W.weaponManager, {
            getFiringHex: () => ({ distanceTo: () => DIST }),
            getShipDefenceValue: () => 12,
            getShipDefenceValuePos: () => 12,
            computeBaseDefenceBreakdown: () => ({ total: 12, base: 12, dew: 0, sdew: 0, bdew: 0, jinking: 0, halfPhase: 0, defensiveEwBeforeWaiver: 0 }),
            computeOEW: () => ({ oew: 2, soew: 0, coatingLock: false }),
            computeJammerNoLock: () => ({ jammermod: 0, noLockMod: 0, oewSuppressed: false, soewSuppressed: false }),
            computeFireControl: () => 3,
            computeShotModifiers: () => ({ defensiveSystems: 0, shieldAdaptation: 0, calledShot: 0, otherTotal: 0, otherDetail: [] }),
            getEdfPenalty: () => 0
        });
    }
    return all;
}

/** An Antimatter weapon: its special range penalty as client/model/weapon/antimatter.js (and antimatter.php) compute it. */
const antimatter = (ballistic: boolean) => ({
    id: 1, name: 'AntimatterConverter', range: 30, distanceRange: 0, rangePenalty: 1, rngNoPenalty: 10, rngNormalPenalty: 20, ballistic,
    specialRangeCalculation: true,
    calculateSpecialRangePenalty(distance: Any) {
        const effective = distance + 3 * CRITS;
        return this.rangePenalty * Math.max(0, effective - this.rngNoPenalty) + this.rangePenalty * Math.max(0, effective - this.rngNormalPenalty);
    }
});
const plain = (ballistic: boolean) => ({ id: 2, name: 'Laser', range: 30, distanceRange: 0, rangePenalty: 1, ballistic });

const shooter = { id: 1, name: 'a' };
const target = { id: 2, name: 'b', shipSizeClass: 3 };
const run = (W: Any, weapon: Any) => toPlain(outcome(() => W.weaponManager.calculateHitChange(shooter, target, weapon, -1)));

describe('weaponManager.calculateHitChange distance', () => {
    it('an Antimatter weapon with ReducedRangeAntimatter crits takes +3 hexes per crit (raw legacy: "8.00" + 3 = 8.003); the rest as recorded', async () => {
        const { ts } = worlds();
        const rec: unknown[] = [];
        for (const ballistic of [false, true]) {
            for (const dist of [0, 5, 8, 12, 25, 30, 31]) {
                for (const crits of [0, 1, 2]) {
                    DIST = dist; CRITS = crits;
                    for (const make of [antimatter, plain]) {
                        const label = `${make.name} ballistic ${ballistic} dist ${dist} crits ${crits}`;
                        const got = run(ts, make(ballistic));
                        rec.push([label, got]);
                    }
                }
            }
        }
        await expectRecorded(rec, 'fixes.hitChance.distance');
        // the intended numbers: 8 hexes + 1 crit = 11 effective, penalty 1 (11-10); 8 + 2 crits = 14, penalty 4
        DIST = 8; CRITS = 1;
        expect(ts.weaponManager.calculateHitChange(shooter, target, antimatter(false), -1).modifiers).toContainEqual({ key: 'range', label: 'Range', value: -1 });
        CRITS = 2;
        expect(ts.weaponManager.calculateHitChange(shooter, target, antimatter(true), -1).modifiers).toContainEqual({ key: 'range', label: 'Range', value: -4 });
        // out of range stays out of range (31 > 30)
        DIST = 31; CRITS = 0;
        expect(ts.weaponManager.calculateHitChange(shooter, target, plain(false), -1).isOutOfRange).toBe(true);
    });
});

/*
 * ts-client-fixes, mine fire control: computeFireControl wrote weapon.fireControl[1] = -4 into a canShootMines weapon
 * whenever it previewed a shot at a Mine, AFTER reading the fire control. So the first preview at a mine had no penalty,
 * every later one had FC -4, and from then on any small (FC[1]) target - mine or not - got FC -4 instead of the
 * weapon's own null, until reload. The server never touches fire control: InterceptorMkI and GuardianArray (and
 * SentinelPointDefense, which inherits it) take `$fireOrder->needed -= 20` at a Mine after the hit chance is rounded
 * (defensive.php calculateHitBase), with fire control from the weapon as it is (null, counted as 0). The TS now does
 * the same and leaves fireControl alone; a 'mineTarget' row shows the -20%.
 */
describe('weaponManager.calculateHitChange at a Mine (canShootMines)', () => {
    let DEF = 12;
    function mineWorlds() {
        const g = () => ({ ...globals(), shipManager: { ...globals().shipManager, hasSpecialAbility: () => false } });
        Object.assign(w, g());
        loadPortedFiles(['client/weaponManager.js'], window);
        const all = { ts: w as Any };
        for (const W of Object.values(all)) {
            Object.assign(W.weaponManager, {
                getFiringHex: () => ({ distanceTo: () => DIST }),
                getShipDefenceValue: () => DEF,
                getShipDefenceValuePos: () => DEF,
                computeBaseDefenceBreakdown: () => ({ total: DEF, base: DEF, dew: 0, sdew: 0, bdew: 0, jinking: 0, halfPhase: 0, defensiveEwBeforeWaiver: 0 }),
                computeOEW: () => ({ oew: 2, soew: 0, coatingLock: false }),
                computeJammerNoLock: () => ({ jammermod: 0, noLockMod: 0, oewSuppressed: false, soewSuppressed: false }),
                computeShotModifiers: () => ({ defensiveSystems: 0, shieldAdaptation: 0, calledShot: 0, otherTotal: 0, otherDetail: [] }),
                getEdfPenalty: () => 0
            });
        }
        return all;
    }
    const interceptor = (fc1: number | null = null) => ({ id: 3, name: 'InterceptorMkI', range: 10, distanceRange: 0, rangePenalty: 2, fireControl: [6, fc1, null], canShootMines: true });
    const mine = { id: 5, name: 'mine', mine: true, shipSizeClass: 1 };
    const lcv = { id: 6, name: 'lcv', shipSizeClass: 0 };
    const hit = (W: Any, weapon: Any, t: Any) => W.weaponManager.calculateHitChange(shooter, t, weapon, -1);
    const runT = (W: Any, weapon: Any, t: Any) => toPlain(outcome(() => hit(W, weapon, t)));

    it('takes -20% at a mine on every preview, keeps fire control (raw legacy: none on the first, FC -4 after, and FC -4 at any small target)', async () => {
        DEF = 12;
        const rec: unknown[] = [];
        for (const dist of [0, 1, 3]) {
            DIST = dist;
            const { ts } = mineWorlds();
            const wt = interceptor();
            // first preview at the mine: 12 + 2 - 2*dist, -20% (raw legacy: no penalty)
            rec.push({ dist, first: runT(ts, interceptor(), mine) });
            const first = hit(ts, wt, mine);
            expect(first.hitChance).toBe((14 - 2 * dist) * 5 - 20);
            expect(first.modifiers).toContainEqual({ key: 'mineTarget', label: 'Defensive Weapon vs Mine', value: -4 });
            // the later previews: the same (raw legacy then had FC -4: same number, other breakdown)
            rec.push({ dist, later: runT(ts, wt, mine) });
            expect(hit(ts, wt, mine).hitChance).toBe(first.hitChance);
            // fire control untouched (raw legacy wrote -4)
            expect(wt.fireControl).toEqual([6, null, null]);
            // a small ship after that: the weapon's own null FC (raw legacy: -4 left over from the mine)
            // freshSmall: a weapon never aimed at a mine, at a small ship
            rec.push({ dist, small: runT(ts, wt, lcv), freshSmall: runT(ts, interceptor(), lcv) });
            const small = hit(ts, wt, lcv);
            expect(small.hitChance).toBe((14 - 2 * dist) * 5);
            expect(small.modifiers.find((m: Any) => m.key === 'mineTarget')).toBeUndefined();
        }
        await expectRecorded(rec, 'fixes.hitChance.mine');
    });

    it('a weapon without canShootMines at a mine, and a non-null FC[1]: as recorded (raw legacy\'s), fire control kept', async () => {
        DEF = 12;
        const rec: unknown[] = [];
        for (const dist of [0, 2]) {
            DIST = dist;
            const { ts } = mineWorlds();
            const laser = { ...plain(false), fireControl: [1, 2, 3] };
            for (let i = 0; i < 2; i++) {
                const got = runT(ts, laser, mine);
                rec.push({ dist, i, laser: got });
            }
            expect(laser.fireControl).toEqual([1, 2, 3]);
            // canShootMines with a real FC[1] (no such weapon today): FC 2 counts, and -20% on top
            const wt = interceptor(2);
            rec.push({ dist, fc2: runT(ts, interceptor(2), mine) });
            expect(hit(ts, wt, mine).hitChance).toBe((14 + 2 - 2 * dist) * 5 - 20);
            expect(wt.fireControl).toEqual([6, 2, null]);
        }
        await expectRecorded(rec, 'fixes.hitChance.mineOther');
    });

    it('the -20% comes off the rounded percentage, as the server (raw legacy FC -4 rounded 12.5 - 20 the other way)', async () => {
        // goal 2.5 (12.5%): server round(12.5) - 20 = -7; folding -4 into the d20 goal gives round(-7.5) = -8
        DIST = 1; DEF = 2.5;
        const half = () => ({ ...interceptor(), rangePenalty: 2 }); // 2.5 + 2 - 2 = 2.5
        const { ts } = mineWorlds();
        const wt = half();
        await expectRecorded(runT(ts, half(), mine), 'fixes.hitChance.mineRounding');
        expect(hit(ts, wt, mine).hitChance).toBe(-7);
        DEF = 12;
    });
});
