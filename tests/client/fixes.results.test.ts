/**
 * ts-client-fixes, wrong results (TYPESCRIPT_CLIENT_REFACTOR.md, "Fix first"): power boosts from string amounts,
 * power.setOnline's skipped entries, the rolls' y offset, AnimationStrategy.removeAnimation. (combatLog's victim link
 * is checked in combatLog.compare.test.ts.) The TS answers are written out (as intended where legacy was wrong), or
 * recorded (data/recorded/fixes.results.rolls.json, recorded while it still matched the UNPATCHED legacy where that was
 * right and the patched legacy (support/legacyFixes.ts) everywhere).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { toPlain } from './support/plain';
import { createRandom } from './support/random';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['shipManager', 'gamedata', 'AnimationStrategy'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

/** The TS module of `file` with the given globals: window is the TS world. */
function tsWorld(file: string, globals: Record<string, unknown>): Any {
    Object.assign(w, globals);
    loadPortedFiles([file], window);
    return w;
}
const worlds = (file: string, globals: () => Record<string, unknown>) => ({ ts: tsWorld(file, globals()) });

// ------------------------------------------------------------------------------------------ power

describe('power.getBoost / getBoostOnTurn', () => {
    it('sum the boost amounts as numbers: the same as raw legacy for number amounts, no concatenation for strings', () => {
        const { ts } = worlds('client/power.js', () => ({ shipManager: {}, gamedata: { turn: 3 } }));
        let strings = 0;
        for (let seed = 1; seed <= 200; seed++) {
            const R = createRandom(seed);
            const asStrings = seed % 2 === 0;
            const entries = Array.from({ length: R.int(0, 5) }, () => {
                const amount = R.int(0, 4);
                return { turn: R.pick([2, 3, 3, '3']), type: R.pick([1, 2, 2, 3]), amount: asStrings ? String(amount) : amount };
            });
            const sys = () => ({ power: entries.map((e) => ({ ...e })) });
            const expectSum = (turn: unknown) => entries.filter((e) => e.turn == turn && e.type == 2).reduce((a, e) => a + Number(e.amount), 0);
            const tsBoost = ts.shipManager.power.getBoost(sys());
            expect(tsBoost, `seed ${seed}`).toBe(expectSum(3));
            expect(ts.shipManager.power.getBoostOnTurn(sys(), 2)).toBe(expectSum(2));
            // seeds where raw legacy concatenated ("0" + "2" ...)
            if (asStrings && entries.filter((e) => e.turn == 3 && e.type == 2).length >= 1) strings++;
        }
        expect(strings).toBeGreaterThan(30);
    });
});

describe('power.setOnline', () => {
    it('removes every offline entry of this turn: the same as raw legacy without adjacent ones, none skipped with them', () => {
        const { ts } = worlds('client/power.js', () => ({ shipManager: {}, gamedata: { turn: 3 } }));
        ts.shipManager.power.isVortexLockedOffline = () => false;
        let adjacent = 0;
        for (let seed = 1; seed <= 300; seed++) {
            const R = createRandom(seed * 13);
            const entries = Array.from({ length: R.int(0, 6) }, (_, i) => ({ id: i, turn: R.pick([2, 3, 3]), type: R.pick([1, 1, 2, 3]), amount: 1 }));
            const run = (W: Any) => {
                const sys = { name: 'laser', displayName: 'Laser', power: entries.map((e) => ({ ...e })) };
                W.shipManager.power.setOnline({ faction: 'Narn Regime', flight: false, systems: [] }, sys, true);
                return toPlain(sys.power);
            };
            const offline = entries.map((e) => e.turn == 3 && e.type == 1);
            const hasAdjacent = offline.some((x, i) => x && offline[i + 1]);
            const got = run(ts);
            expect(got, `seed ${seed}`).toEqual(toPlain(entries.filter((e, i) => !offline[i])));
            if (hasAdjacent) adjacent++; // raw legacy skipped one of them
        }
        expect(adjacent).toBeGreaterThan(20);
    });
});

// ------------------------------------------------------------------------------------------ rolls

describe('movement.doRoll / doEmergencyRoll', () => {
    it('the roll move keeps the last move\'s y offset; everything else as recorded', async () => {
        const globals = () => ({ shipManager: { getIniativeOrder: () => 4 }, gamedata: { turn: 6 } });
        const { ts } = worlds('client/movement.js', globals);
        Object.assign(ts.shipManager.movement, { canRoll: () => true, canEmergencyRoll: () => true, autoAssignThrust: () => undefined, updateAssignThrust: () => undefined });
        const recorded: Record<string, unknown> = {};
        for (const how of ['doRoll', 'doEmergencyRoll']) {
            const run = (W: Any) => {
                const ship: Any = { id: 1, rollcost: 2, movement: [{ position: { q: 1, r: 2 }, xOffset: 11, yOffset: -7, facing: 2, heading: 3, speed: 5 }] };
                W.shipManager.movement[how](ship);
                return toPlain({ roll: ship.movement[1], rolling: ship.rolling });
            };
            const got = run(ts) as Any;
            recorded[how] = got;
            expect(got.roll.xOffset).toBe(11);
            expect(got.roll.yOffset).toBe(-7);
        }
        await expectRecorded(recorded, 'fixes.results.rolls');
    });
});

// ------------------------------------------------------------------------------------------ AnimationStrategy

describe('AnimationStrategy.removeAnimation', () => {
    it('removes the given animation only (raw legacy removed them all) and deactivates it', () => {
        const file = 'client/renderer/animationStrategy/AnimationStrategy.js';
        const { ts } = worlds(file, () => ({ shipManager: {}, gamedata: {} }));
        const run = (W: Any) => {
            const log: string[] = [];
            const anims = ['a', 'b', 'c'].map((name) => ({ name, deactivate: () => log.push(`deactivate ${name}`) }));
            const self = { animations: anims.slice() };
            W.AnimationStrategy.prototype.removeAnimation.call(self, anims[1]);
            return { left: self.animations.map((a) => a.name), log };
        };
        const got = run(ts);
        expect(got).toEqual({ left: ['a', 'c'], log: ['deactivate b'] });
    });
});
