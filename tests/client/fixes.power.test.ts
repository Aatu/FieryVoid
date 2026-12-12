/**
 * ts-client-fixes, power: getAllReactors' sort comparator answered 1 for two reactors in the same location whichever way
 * round it was asked, so their order (and with it which reactor's output a base starts its balance from, reactors[0])
 * was left to the browser's sort. V8's sort keeps such ties in place, so Chrome never showed it; an engine whose sort
 * compares the other way round reversed them. Now ties answer 0 and keep their order in every engine.
 *
 * Both orders are written out: as the UNPATCHED legacy answered where it worked (V8's own sort), and as intended where
 * it was wrong (a sort that asks cmp(earlier, later) and swaps on > 0).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const savedShipManager = w.shipManager;
const nativeSort = Array.prototype.sort; // eslint-disable-line @typescript-eslint/unbound-method
afterEach(() => {
    Array.prototype.sort = nativeSort; // eslint-disable-line no-extend-native
    if (savedShipManager === undefined) delete w.shipManager; else w.shipManager = savedShipManager;
});

/** A correct stable insertion sort for a consistent comparator, which asks cmp(earlier, later) and swaps on > 0. */
const PROBE_SORT = `function (cmp) {
    for (var i = 1; i < this.length; i++) {
        for (var j = i; j > 0 && cmp(this[j - 1], this[j]) > 0; j--) { var t = this[j - 1]; this[j - 1] = this[j]; this[j] = t; }
    }
    return this;
}`;

function worlds() {
    w.shipManager = {};
    loadPortedFiles(['client/power.js'], window);
    return { ts: w };
}

/** A base's reactors, two pairs sharing a location, listed out of location order; plus other systems. */
const ship = () => ({
    base: true,
    systems: [
        { id: 1, name: 'reactor', location: 0, output: 20 },
        { id: 2, name: 'scanner', location: 0 },
        { id: 3, name: 'reactor', location: 2, output: 5 },
        { id: 4, name: 'reactor', location: 1, output: 6 },
        { id: 5, name: 'reactor', location: 0, output: 12 },
        { id: 6, name: 'reactor', location: 1, output: 7 }
    ]
});
const ids = (W: Any) => W.shipManager.power.getAllReactors(ship()).map((s: Any) => s.id);

describe('power.getAllReactors', () => {
    it('with V8\'s sort: as raw legacy (by location, ties in listed order)', () => {
        const { ts } = worlds();
        expect(ids(ts)).toEqual([1, 5, 4, 6, 3]);
    });

    it('with a sort that compares the other way round: ties keep their order (raw legacy reversed them)', () => {
        const { ts } = worlds();
        Array.prototype.sort = (0, eval)(`(${PROBE_SORT})`); // eslint-disable-line no-extend-native
        const got = ids(ts);
        Array.prototype.sort = nativeSort; // eslint-disable-line no-extend-native
        expect(got).toEqual([1, 5, 4, 6, 3]);
        // raw legacy answered [5, 1, 6, 4, 3]: a base's balance started from reactor 5's output
    });
});
