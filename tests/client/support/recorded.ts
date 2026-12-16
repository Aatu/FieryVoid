/**
 * Recorded TS results: every client test checks the TS answers against files in tests/client/data/recorded/<name>.json
 * (recorded while the tests still compared with the legacy client, retired 2026-12; parts the TS changed on purpose
 * were recorded as TS answers). One array entry per line.
 *
 * Update after a deliberate change with `npx vitest run tests/client/<file> --update` (the flag after the file), and
 * read the diff.
 */
import { createHash } from 'node:crypto';
import { expect } from 'vitest';
import { outcome } from './plain';

/**
 * A number as recordings keep it, the same on every machine: a decimal to 9 significant digits, and below 1e-9 as 0.
 * The trig and square roots behind many results can differ in the last bit between processors (Apple Silicon against
 * x64 Linux or Windows, found 2026-12-15), and a recording that hashes thousands of numbers caught every such bit.
 * Integers, NaN and the infinities are kept as they are; any real change moves a result far more than this.
 */
export function stableNumber(v: number): number {
    if (!Number.isFinite(v) || Number.isInteger(v)) return v;
    if (Math.abs(v) < 1e-9) return 0;
    return Number(v.toPrecision(9));
}

/** A JSON.stringify replacer: every number as stableNumber. For a test's own hashes and sizes of results. */
export function stableNumbers(_key: string, v: unknown): unknown {
    return typeof v === 'number' ? stableNumber(v) : v;
}

/** JSON keeps no undefined, NaN, Infinity or -0: they are written as tagged strings, so a recording tells them apart
 *  (a property set to undefined is kept as "~undefined", a missing one is absent). Other numbers as stableNumber. */
function special(_key: string, v: unknown): unknown {
    if (v === undefined) return '~undefined';
    if (typeof v === 'number') {
        if (Number.isNaN(v)) return '~NaN';
        if (v === Infinity) return '~Infinity';
        if (v === -Infinity) return '~-Infinity';
        if (Object.is(v, -0)) return '~-0';
        return stableNumber(v);
    }
    if (typeof v === 'bigint') return '~' + String(v) + 'n';
    return v;
}

function serialise(value: unknown): string {
    const line = (v: unknown) => JSON.stringify(v, special) ?? '"~undefined"';
    if (Array.isArray(value)) return '[\n' + value.map(line).join(',\n') + '\n]\n';
    if (value && typeof value === 'object') {
        return '{\n' + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + line(v)).join(',\n') + '\n}\n';
    }
    return line(value) + '\n';
}

/** The TS answer for this part, against its recording (a test in tests/client: data/recorded/<name>.json). */
export async function expectRecorded(value: unknown, name: string): Promise<void> {
    await expect(serialise(value), `recorded part "${name}"`).toMatchFileSnapshot(`./data/recorded/${name}.json`);
}

/**
 * A recorded sweep: every input's TS outcome (a plain result or the thrown error, as plain.ts outcome), in
 * data/recorded/<name>.json (it replaced compare.ts expectSameForAll: the inputs come from the same seeded
 * generator, so the recording holds what legacy answered for them). The first `shown` cases are written out
 * one per line (readable diffs); the rest of a long sweep only as a count and a SHA-256 of their outcomes, so a big
 * sweep keeps its whole strength in a small file. If only the digest changes, raise `shown` for a run to see where.
 */
export async function expectRecordedForAll<I>(name: string, inputs: readonly I[], ts: (input: I) => unknown, shown = 50): Promise<void> {
    // the rest hashed one case at a time (the cases' JSON joined by newlines), so a sweep of big outcomes never
    // holds them all at once
    const lines: unknown[] = [];
    const hash = createHash('sha256');
    let rest = 0;
    inputs.forEach((input) => {
        const result = outcome(() => ts(input));
        if (lines.length < shown) { lines.push(result); return; }
        hash.update((rest > 0 ? '\n' : '') + JSON.stringify(result, special));
        rest++;
    });
    if (rest > 0) lines.push({ rest, sha256: hash.digest('hex') });
    await expectRecorded(lines, name);
}
