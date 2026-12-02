import { expect } from 'vitest';
import { outcome, toPlain } from './plain';
import { compareView, type LogPolicy } from './recorder';

/**
 * Run every input through the legacy function and the TS function and require identical
 * outcomes: the same plain result, or the same thrown error. Stops at the first difference and
 * names the input, so a failure points straight at a reproducible case.
 */
export function expectSameForAll<I>(
    label: string,
    inputs: readonly I[],
    legacy: (input: I) => unknown,
    ts: (input: I) => unknown
): void {
    inputs.forEach((input, index) => {
        const expected = outcome(() => legacy(input));
        const actual = outcome(() => ts(input));
        expect(actual, `${label}: case ${index}, input ${safeJson(input)}`).toEqual(expected);
    });
}

function safeJson(value: unknown): string {
    try {
        return JSON.stringify(toPlain(value));
    } catch {
        return String(value);
    }
}

/** n inputs from a generator. */
export function generate<T>(n: number, make: (index: number) => T): T[] {
    return Array.from({ length: n }, (_, i) => make(i));
}

/**
 * Compare two call logs under a policy (recorder.ts: strict = every entry; boundary = without declared
 * queries, order kept per collaborator between markers). Entry by entry with its index, so a failure names
 * the first difference; then the lengths.
 */
export function expectSameLog(actual: readonly unknown[], expected: readonly unknown[], policy: LogPolicy, label = 'log'): void {
    const a = compareView(actual, policy);
    const e = compareView(expected, policy);
    const n = Math.min(a.length, e.length);
    for (let i = 0; i < n; i++) expect([i, a[i]], label).toEqual([i, e[i]]);
    expect(a.length, `${label} length`).toBe(e.length);
}
