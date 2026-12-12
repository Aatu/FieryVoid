/**
 * Recorded TS results (step 2 of the legacy client's retirement): a scenario part whose TS answer differs from the
 * frozen legacy client ON PURPOSE (a TS-only redesign, e.g. the replay's timeline) is pinned as a file snapshot of the
 * TS answer instead of compared with legacy. The other parts of the same scenario keep comparing with legacy.
 *
 * Files: tests/client/data/recorded/<name>.json, one array entry per line. Update with `yarn vitest run -u <test>`
 * after a deliberate change, and read the diff.
 */
import { createHash } from 'node:crypto';
import { expect } from 'vitest';
import { outcome } from './plain';

/** JSON keeps no undefined, NaN, Infinity or -0: they are written as tagged strings, so a recording tells them apart
 *  (a property set to undefined is kept as "~undefined", a missing one is absent). */
function special(_key: string, v: unknown): unknown {
    if (v === undefined) return '~undefined';
    if (typeof v === 'number') {
        if (Number.isNaN(v)) return '~NaN';
        if (v === Infinity) return '~Infinity';
        if (v === -Infinity) return '~-Infinity';
        if (Object.is(v, -0)) return '~-0';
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
 * data/recorded/<name>.json. Replaces compare.ts expectSameForAll once the legacy side goes: the inputs come from the
 * same seeded generator, so the recording holds what legacy answered for them. The first `shown` cases are written out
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
