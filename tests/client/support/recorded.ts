/**
 * Recorded TS results (step 2 of the legacy client's retirement): a scenario part whose TS answer differs from the
 * frozen legacy client ON PURPOSE (a TS-only redesign, e.g. the replay's timeline) is pinned as a file snapshot of the
 * TS answer instead of compared with legacy. The other parts of the same scenario keep comparing with legacy.
 *
 * Files: tests/client/data/recorded/<name>.json, one array entry per line. Update with `yarn vitest run -u <test>`
 * after a deliberate change, and read the diff.
 */
import { expect } from 'vitest';

function serialise(value: unknown): string {
    const line = (v: unknown) => JSON.stringify(v === undefined ? null : v);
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
