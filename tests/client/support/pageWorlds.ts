/**
 * Shared plumbing for the small game-page comparison tests (botPanel, replayUI, moveTooltip, windowevents):
 * a "world" is where one side's globals live - the legacy vm sandbox, or the test's real jsdom window for
 * the port (published there, as the page does). A world can set or delete a global; the TS world remembers
 * every property descriptor it touched and puts them back afterwards.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export const ABSENT = Symbol('absent');

export interface PageWorld {
    kind: 'legacy' | 'ts';
    /** The global object: the sandbox, or window. */
    g: Any;
    set(key: string, value: unknown): void;
    restore(): void;
}

export function legacyPageWorld(sandbox: Any): PageWorld {
    return {
        kind: 'legacy',
        g: sandbox,
        set(key, value) { if (value === ABSENT) delete sandbox[key]; else sandbox[key] = value; },
        restore() { /* the sandbox is thrown away */ }
    };
}

export function tsPageWorld(): PageWorld {
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    const remember = (key: string) => { if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(w, key)); };
    return {
        kind: 'ts',
        g: w,
        set(key, value) {
            remember(key);
            delete w[key];
            if (value !== ABSENT) Object.defineProperty(w, key, { configurable: true, enumerable: true, writable: true, value });
        },
        restore() {
            for (const [key, desc] of [...saved].reverse()) {
                delete w[key];
                if (desc) Object.defineProperty(w, key, desc);
            }
            saved.clear();
        }
    };
}

/** Let jQuery's (asynchronous) ready handlers run. */
export const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0)); };

/**
 * Exceptions thrown inside DOM event listeners are reported on window as "error" events, not thrown out of
 * dispatchEvent. Catch them into the log (and cancel them, so jsdom does not print them).
 */
export function captureListenerErrors(note: (name: string, args: unknown[]) => void): () => void {
    const onError = (e: ErrorEvent) => {
        const err = e.error as { name?: string; message?: string } | undefined;
        note('uncaught', [err ? `${err.name}: ${err.message}` : e.message]);
        e.preventDefault();
    };
    window.addEventListener('error', onError);
    return () => window.removeEventListener('error', onError);
}
