/**
 * A stand-in for CanvasRenderingContext2D that records every method call and property write, in
 * order, so 2D drawing code can be compared on DATA rather than pixels. Reading a property that
 * was written returns the written value; reading anything else gives a recording function.
 */
export function createRecordingContext(log: unknown[], name = 'ctx'): CanvasRenderingContext2D {
    const state: Record<string, unknown> = {};
    return new Proxy({}, {
        get(_target, key) {
            if (typeof key === 'symbol') return undefined;
            if (key in state) return state[key];
            return (...args: unknown[]) => {
                log.push([name, key, args]);
            };
        },
        set(_target, key, value) {
            if (typeof key === 'symbol') return false;
            log.push([name, `${key}=`, value]);
            state[key] = value;
            return true;
        }
    }) as CanvasRenderingContext2D;
}
