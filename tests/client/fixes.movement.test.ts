/**
 * ts-client-fixes, movement: an OSAT's turn costs no thrust (requiredThrust []), but doNormalTurn still copied
 * requiredThrust[0] into assignedThrust[0], storing undefined, so getRemainingEngineThrust summed undefined and read NaN
 * for the rest of the turn. As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it worked, as
 * intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['shipManager', 'gamedata', 'webglScene', 'mathlib', 'officers'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

function worlds(file: string, globals: () => Record<string, unknown>) {
    const raw = createLegacyWorld([file], globals(), true);
    const patched = createLegacyWorld([file], globals());
    Object.assign(w, globals());
    loadPortedFiles([file], window);
    return { raw, patched, ts: w as Any };
}

describe('movement.doNormalTurn: assignedThrust of an OSAT turn', () => {
    it('an OSAT turn assigns nothing and the remaining thrust stays a number (raw legacy: [undefined], NaN); flights and ships as before', () => {
        const globals = () => ({
            gamedata: { turn: 3, gamephase: 2 },
            mathlib: { addToHexFacing: (f: number, s: number) => (f + s + 6) % 6 },
            shipManager: {
                getIniativeOrder: () => 2,
                systems: { isDestroyed: () => false, getOutput: () => 4, getSystemListThrustBoosted: () => [] },
                criticals: { hasCritical: () => 0 },
                power: { isOffline: () => false, getBoost: () => 0 }
            },
            webglScene: { customEvent: () => undefined }
        });
        const { raw, patched, ts } = worlds('client/movement.js', globals);
        const run = (W: Any, kind: 'osat' | 'microsat' | 'flight' | 'ship') => {
            const ship: Any = {
                id: 1, osat: kind === 'osat' || kind === 'microsat', flight: kind === 'microsat' || kind === 'flight', freethrust: 6,
                systems: [{ id: 0, name: 'engine' }], turncost: 1, turndelaycost: 1,
                movement: [{ id: 1, type: 'start', turn: 3, commit: true, position: { q: 0, r: 0 }, facing: 0, heading: 0, speed: 2, value: 0, requiredThrust: [], assignedThrust: [], preturn: false }]
            };
            Object.assign(W.shipManager.movement, {
                isChargeSnap: () => false, calculateRequiredThrust: () => [1, null, null, null, null],
                autoAssignThrust: () => undefined, updateAssignThrust: () => undefined
            });
            const turn = outcome(() => W.shipManager.movement.doNormalTurn(ship, true));
            const rem = outcome(() => W.shipManager.movement.getRemainingEngineThrust(ship));
            return { turn, row: toPlain(ship.movement[1]), assignedLength: ship.movement[1]?.assignedThrust.length, rem };
        };
        for (const kind of ['osat', 'microsat', 'flight', 'ship'] as const) {
            const got = run(ts, kind);
            expect(run(patched, kind), kind).toEqual(got);
            const legacy = run(raw, kind);
            if (kind === 'osat') {
                expect(got.assignedLength).toBe(0);
                expect(got.rem).toEqual({ ok: 4 });
                expect(legacy.assignedLength).toBe(1);
                expect(legacy.rem).toEqual({ ok: NaN });
            } else {
                expect(legacy, kind).toEqual(got);
            }
        }
    });
});
