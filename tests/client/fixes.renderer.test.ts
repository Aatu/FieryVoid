/**
 * ts-client-fixes, renderer slips: ShipIcon.getMovementAfter added 1 to a string key ("2" + 1 = "21"), PhaseStrategy.deactivate
 * handed its clean-up callback to getArray (which takes none, so side sprites and highlights stayed on), and
 * SystemDestroyedEffect.cleanUp reset its list to an object (add/render after it threw). The TS answers are written out
 * (as intended, or as the UNPATCHED legacy answered where it was right); getMovementBefore is recorded
 * (data/recorded/fixes.renderer.movementBefore.json, recorded while it still matched the raw legacy). Each method runs
 * on a stub `this` that answers any property.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { outcome } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['TextSprite', 'AssetManager', 'coordinateConverter', 'THREE', 'Animation', 'ShipIcon', 'PhaseStrategy', 'SystemDestroyedEffect', 'UI', 'gamedata', 'shipManager'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

/** Anything: every property is another stub, and calling or constructing one returns a stub. */
const stub = (): Any => new Proxy(function () { /* */ }, { get: (t: Any, k) => (k in t ? t[k] : (t[k] = stub())), apply: () => stub(), construct: () => stub() });
/** A stub `this` with the given own properties. */
const self = (own: Record<string, unknown>) => { const s = stub(); Object.assign(s, own); return s; };

/** The TS world of one file. */
function worlds(file: string, before: string[] = []) {
    const globals = () => ({ UI: stub(), gamedata: stub(), shipManager: stub(), THREE: stub(), TextSprite: stub(), AssetManager: stub(), coordinateConverter: stub() });
    Object.assign(w, globals());
    loadPortedFiles([...before, file], window);
    return { ts: w as Any };
}

describe('ShipIcon.getMovementAfter', () => {
    it('returns the next move (raw legacy: null, or the 21st move after the 2nd); getMovementBefore unchanged', async () => {
        const { ts } = worlds('client/renderer/icon/ShipIcon.js');
        const moves = Array.from({ length: 25 }, (_, i) => ({ n: i }));
        const after = (W: Any, i: number) => W.ShipIcon.prototype.getMovementAfter.call({ movements: moves }, moves[i]);
        const before = (W: Any, i: number) => W.ShipIcon.prototype.getMovementBefore.call({ movements: moves }, moves[i]);
        await expectRecorded(moves.map((_, i) => before(ts, i)), 'fixes.renderer.movementBefore');
        for (let i = 0; i < moves.length; i++) {
            expect(after(ts, i), `after ${i}`).toBe(moves[i + 1] ?? null);
        }
        expect(after(ts, 4)).toBe(moves[5]);
        expect(after(ts, 24)).toBe(null);
        expect(after(ts, 99 as number)).toBe(null); // not in the list
    });
});

describe('PhaseStrategy.deactivate', () => {
    it('hides every icon\'s side sprite and highlight (raw legacy never did); returns this', () => {
        const { ts } = worlds('client/renderer/phaseStrategy/PhaseStrategy.js');
        const run = (W: Any) => {
            const log: string[] = [];
            const icons = [1, 2, 3].map((id) => ({
                showSideSprite: (v: boolean) => log.push(`side ${id} ${v}`),
                setHighlighted: (v: boolean) => log.push(`highlight ${id} ${v}`),
                hideWeaponArcs: () => undefined
            }));
            const s = self({ shipIconContainer: self({ getArray: () => icons }), selectedShip: null, selectFromShips: null });
            const result = W.PhaseStrategy.prototype.deactivate.call(s);
            return { log, same: result === s, inactive: s.inactive };
        };
        const got = run(ts);
        expect(got).toEqual({ log: ['side 1 false', 'highlight 1 false', 'side 2 false', 'highlight 2 false', 'side 3 false', 'highlight 3 false'], same: true, inactive: true });
    });
});

describe('SystemDestroyedEffect.cleanUp', () => {
    it('leaves an empty list: add() after it works (raw legacy threw); the clean-up itself as raw legacy', () => {
        const { ts } = worlds('client/renderer/animationStrategy/animation/effects/SystemDestroyedEffect.js', ['client/renderer/animationStrategy/animation/Animation.js']);
        const run = (W: Any) => {
            const log: string[] = [];
            const e = new W.SystemDestroyedEffect({ remove: () => log.push('scene.remove'), add: () => undefined });
            e.destroyedTexts = [{ sprite: { mesh: {}, destroy: () => log.push('destroy') } }];
            e.cleanUp();
            return { log, list: Array.isArray(e.destroyedTexts) && e.destroyedTexts.length === 0, add: outcome(() => { e.add({ x: 0, y: 0 }, [{ name: 'Laser' }], 0); return e.destroyedTexts.length; }) };
        };
        const got = run(ts);
        expect(got.log).toEqual(['scene.remove', 'destroy']);
        expect(got.list).toBe(true);
        expect(got.add).toEqual(outcome(() => 1));
    });
});
