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
    // Typed arrays (particle buffers hold thousands of floats): a digest over every value, in
    // order, instead of one key per index. Any difference in any element changes it.
    if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
        const items = value as unknown as ArrayLike<number>;
        let hash = 7;
        for (let i = 0; i < items.length; i++) {
            const text = String(items[i]);
            for (let j = 0; j < text.length; j++) hash = (hash * 31 + text.charCodeAt(j)) | 0;
            hash = (hash * 31 + 44) | 0;
        }
        return { typedArray: (value as object).constructor.name, length: items.length, digest: hash };
    }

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
        // and V8 quotes the expression in "x is not a function" messages. Strip the rewrite. Likewise the TS
        // code names legacy's bare globals through `window.` (`window.gamedata.isMyShip is not a function`).
        const message = String(e.message).replace(/__vite_ssr_import_\d+__\./g, '').replace(/\bwindow\./g, '');
        return { threw: `${e.name}: ${message}` };
    }
}

/** Keys a `for...in` loop sees, own and inherited, in order. */
export function forInKeys(value: object): string[] {
    const keys: string[] = [];
    for (const key in value) keys.push(key);
    return keys;
}
