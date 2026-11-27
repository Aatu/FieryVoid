/**
 * Turn any value into plain data, so results from the legacy sandbox (another realm) and from the
 * TS code can be compared with toEqual. Class instances keep their class name in `__class`, so a
 * legacy `Offset` and a TS `Offset` compare equal but an `Offset` and a plain `{q, r}` don't.
 */
export function toPlain(value: unknown, depth = 0): unknown {
    if (depth > 20) return '[too deep]';
    if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return value;
    if (typeof value === 'function') return `[function ${(value as { name?: string }).name ?? ''}]`;
    if (Array.isArray(value)) return value.map((item) => toPlain(item, depth + 1));

    const out: Record<string, unknown> = {};
    const proto = Object.getPrototypeOf(value);
    const className = proto && proto.constructor && proto.constructor.name;
    if (className && className !== 'Object') out.__class = className;
    for (const key of Object.keys(value)) {
        out[key] = toPlain((value as Record<string, unknown>)[key], depth + 1);
    }
    return out;
}

export type Outcome = { ok: unknown } | { threw: string };

/** Run `fn` and capture its plain result, or the error it threw (by name and message). */
export function outcome(fn: () => unknown): Outcome {
    try {
        return { ok: toPlain(fn()) };
    } catch (error) {
        const e = error as { name?: string; message?: string };
        // Vitest rewrites imported names in TS code (`mathlib` -> `__vite_ssr_import_1__.mathlib`),
        // and V8 quotes the expression in "x is not a function" messages. Strip the rewrite.
        const message = String(e.message).replace(/__vite_ssr_import_\d+__\./g, '');
        return { threw: `${e.name}: ${message}` };
    }
}

/** Keys a `for...in` loop sees, own and inherited, in order. */
export function forInKeys(value: object): string[] {
    const keys: string[] = [];
    for (const key in value) keys.push(key);
    return keys;
}
