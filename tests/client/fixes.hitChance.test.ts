/**
 * ts-client-fixes, hit chance: calculateHitChange measured the distance as a toFixed(2) STRING, and Antimatter's special
 * range penalty (`distance + 3*crits`, ReducedRangeAntimatter) then concatenated "8.00" + 3 = "8.003" instead of 11, so a
 * damaged Antimatter weapon showed a better hit chance than the server's (antimatter.php calculateRangePenalty adds 3 per
 * crit to a number). The distance is now a number. As the other fixes.* tests: the TS answers as the UNPATCHED legacy
 * where it worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 *
 * The hit-chance helpers around the distance (defence, OEW, jammer, fire control, shot modifiers, EDF) are identical
 * stubs on each world's weaponManager; calculateRangePenalty, goalToPercent and the out-of-range check run for real.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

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
    const raw = createLegacyWorld(['client/weaponManager.js'], globals(), true);
    const patched = createLegacyWorld(['client/weaponManager.js'], globals());
    Object.assign(w, globals());
    loadPortedFiles(['client/weaponManager.js'], window);
    const all = { raw, patched, ts: w as Any };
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
/** The Antimatter penalty at an effective distance (rngNoPenalty 10, rngNormalPenalty 20). */
const pen = (d: number) => Math.max(0, d - 10) + Math.max(0, d - 20);
const plain = (ballistic: boolean) => ({ id: 2, name: 'Laser', range: 30, distanceRange: 0, rangePenalty: 1, ballistic });

const shooter = { id: 1, name: 'a' };
const target = { id: 2, name: 'b', shipSizeClass: 3 };
const run = (W: Any, weapon: Any) => toPlain(outcome(() => W.weaponManager.calculateHitChange(shooter, target, weapon, -1)));

describe('weaponManager.calculateHitChange distance', () => {
    it('an Antimatter weapon with ReducedRangeAntimatter crits takes +3 hexes per crit (raw legacy: "8.00" + 3 = 8.003); the rest as raw legacy', () => {
        const { raw, patched, ts } = worlds();
        for (const ballistic of [false, true]) {
            for (const dist of [0, 5, 8, 12, 25, 30, 31]) {
                for (const crits of [0, 1, 2]) {
                    DIST = dist; CRITS = crits;
                    for (const make of [antimatter, plain]) {
                        const label = `${make.name} ballistic ${ballistic} dist ${dist} crits ${crits}`;
                        const got = run(ts, make(ballistic));
                        expect(run(patched, make(ballistic)), label).toEqual(got);
                        const legacy = run(raw, make(ballistic));
                        if (make === antimatter && crits > 0 && dist <= 30 && pen(dist + 3 * crits) !== pen(Number(`${dist}.00${3 * crits}`))) expect(legacy, label).not.toEqual(got);
                        else expect(legacy, label).toEqual(got);
                    }
                }
            }
        }
        // the intended numbers: 8 hexes + 1 crit = 11 effective, penalty 1 (11-10); 8 + 2 crits = 14, penalty 4
        DIST = 8; CRITS = 1;
        expect(ts.weaponManager.calculateHitChange(shooter, target, antimatter(false), -1).modifiers).toContainEqual({ key: 'range', label: 'Range', value: -1 });
        expect(raw.weaponManager.calculateHitChange(shooter, target, antimatter(false), -1).modifiers.find((m: Any) => m.key === 'range')).toBeUndefined(); // 8.003: no penalty
        CRITS = 2;
        expect(ts.weaponManager.calculateHitChange(shooter, target, antimatter(true), -1).modifiers).toContainEqual({ key: 'range', label: 'Range', value: -4 });
        // out of range stays out of range (31 > 30) in every world
        DIST = 31; CRITS = 0;
        expect(ts.weaponManager.calculateHitChange(shooter, target, plain(false), -1).isOutOfRange).toBe(true);
    });
});
