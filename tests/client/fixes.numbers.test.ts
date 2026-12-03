/**
 * ts-client-fixes: integer strings in the server's game data become numbers once, at gamedata.parseServerData
 * (client-ts/serverNumbers.ts). Checked per key, at the top and deep inside ships, for what must NOT change, and that
 * the patched legacy (support/legacyFixes.ts) converts a payload exactly as the TS does.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { normaliseServerNumbers, SERVER_NUMBER_KEYS } from '../../source/public/client-ts/serverNumbers';
import { createLegacyWorld } from './support/legacyWorld';
import { toPlain } from './support/plain';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const saved = w.gamedata;
afterEach(() => { w.gamedata = saved; });

/** parseServerData of the TS and of the patched legacy. A payload without `id` returns right after the conversion. */
function parsers() {
    loadPortedFiles(['client/gamedata.js'], window);
    const ts = w.gamedata;
    const legacy = createLegacyWorld(['client/gamedata.js'], {}).gamedata;
    return { ts: (d: Any) => { ts.parseServerData(d); return d; }, legacy: (d: Any) => { legacy.parseServerData(d); return d; } };
}

const nest = (key: string, v: unknown) => ({ ships: [{ systems: [{ power: [{ [key]: v }] }] }] });
const deep = (d: Any) => d.ships[0].systems[0].power[0];

describe('normaliseServerNumbers', () => {
    for (const key of SERVER_NUMBER_KEYS) {
        it(`${key}: an integer string becomes a number, at the top, deep down and in an array`, () => {
            const { ts, legacy } = parsers();
            for (const parse of [ts, legacy, normaliseServerNumbers]) {
                // a top-level id would take parseServerData on past the conversion: that one through the function alone
                const top = key === 'id' ? normaliseServerNumbers : parse;
                expect(top({ [key]: '12' })[key]).toBe(12);
                expect(top({ [key]: '-1' })[key]).toBe(-1);
                expect(deep(parse(nest(key, '3')))[key]).toBe(3);
                expect(toPlain(top({ [key]: ['1', '2', 'x', 4] })[key])).toEqual([1, 2, 'x', 4]);
            }
        });
    }

    it('leaves alone: non-integer strings, other keys, numbers, null, objects', () => {
        const { ts, legacy } = parsers();
        for (const parse of [ts, legacy, normaliseServerNumbers]) {
            const d = parse({
                name: '12', description: '7', ships: [{ name: '3', phpclass: '42', shipClass: '1' }],
                fire: { id: '1_2_3', x: 'null', type: 'normal', turn: 4, firingMode: null, shots: '1.5', team: ' 2', slot: '', value: 'thisTurn', amount: '1e2' }
            }) as Any;
            expect(toPlain(d)).toEqual({
                name: '12', description: '7', ships: [{ name: '3', phpclass: '42', shipClass: '1' }],
                fire: { id: '1_2_3', x: 'null', type: 'normal', turn: 4, firingMode: null, shots: '1.5', team: ' 2', slot: '', value: 'thisTurn', amount: '1e2' }
            });
        }
    });

    it('a shared object is converted once; the patched legacy converts random payloads exactly as the TS', () => {
        const shared: Any = { turn: '2' };
        const d: Any = { a: shared, b: shared };
        normaliseServerNumbers(d);
        expect(d.a.turn).toBe(2);

        const { ts, legacy } = parsers();
        const strings = ['0', '1', '17', '-3', '1_2', 'move', '2.5', '', 'null', 'abc'];
        for (let seed = 1; seed <= 50; seed++) {
            const make = () => {
                const R = createRandom(seed);
                const leaf = () => (R.chance(0.6) ? R.pick(strings) : R.pick([1, 2, null, true]));
                const obj = (depth: number): Any => {
                    const o: Any = {};
                    for (let i = 0; i < R.int(1, 5); i++) {
                        const key = R.chance(0.7) ? R.pick(SERVER_NUMBER_KEYS as string[]) : R.pick(['name', 'notes', 'data', 'x']);
                        o[key] = depth > 0 && R.chance(0.3) ? (R.chance(0.5) ? obj(depth - 1) : [obj(depth - 1), leaf()]) : R.chance(0.15) ? [leaf(), leaf()] : leaf();
                    }
                    delete o.id; // keeps parseServerData from going on past the conversion
                    return o;
                };
                return { ships: [obj(3), obj(3)], slots: { 1: obj(2) }, turn: leaf() };
            };
            const want = toPlain(normaliseServerNumbers(make()));
            expect(toPlain(ts(make())), `seed ${seed}`).toEqual(want);
            expect(toPlain(legacy(make())), `seed ${seed}`).toEqual(want);
        }
    });
});
