/**
 * A recording stand-in for a whole family of still-legacy collaborators at once (managers, UI
 * singletons, menu classes, panels): every property read on it returns another recorder, and every
 * call, `new` and assignment is logged by its dotted path. Code that only TALKS to a collaborator can
 * then be compared on exactly what it said, without a hand-written stub for each method.
 *
 * Where a branch needs a real answer, `answers` supplies it, keyed by path: a value for a read
 * (`'gamedata.turn': 3`, `'gamedata.ships': [...]`) or a function for a call (`'shipManager.isDestroyed()':
 * (ship) => ...`). Anything else read is a further recorder (truthy, callable, constructible), and
 * anything called returns undefined.
 *
 * Build one per world from the same answers: the logs must match entry for entry. Arguments are
 * summarised (ids for game objects, paths for recorders, tags for elements), so values from either
 * realm compare equal.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const PATH = Symbol('recorder path');

export function recorderPath(value: unknown): string | undefined {
    return (value && (typeof value === 'function' || typeof value === 'object')) ? (value as Any)[PATH] : undefined;
}

/** Plain, comparable summary of a value passed to or set on a recorder. */
export function summarise(value: unknown, depth = 0): unknown {
    const path = recorderPath(value);
    if (path) return `<${path}>`;
    if (value === null || value === undefined || typeof value !== 'object') {
        return typeof value === 'function' ? `fn:${(value as Any).name || 'anonymous'}` : value;
    }
    if (depth > 2) return '…';
    const v = value as Any;
    if (typeof v.nodeType === 'number') return `<${String(v.nodeName).toLowerCase()}${v.id ? '#' + v.id : ''}>`;
    if (Array.isArray(v)) return v.map((x) => summarise(x, depth + 1));
    // Named game objects (ships, systems) by id; anything else (a move, a payload) in full.
    if (v.id !== undefined && v.name !== undefined && (typeof v.id === 'number' || typeof v.id === 'string')) return `#${v.id}`;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(v).slice(0, 12)) out[key] = summarise(v[key], depth + 1);
    return out;
}

export function createRecorder(log: unknown[], answers: Record<string, unknown> = {}) {
    const cache = new Map<string, Any>();
    let instances = 0;

    const make = (path: string): Any => {
        if (cache.has(path)) return cache.get(path);
        const assigned = new Map<PropertyKey, unknown>();
        const target = function () { /* recorder */ };
        const proxy: Any = new Proxy(target, {
            get(_t, key) {
                if (key === PATH) return path;
                if (key === Symbol.toPrimitive) return () => `[${path}]`;
                if (typeof key === 'symbol') return undefined;
                if (key === 'then' || key === 'toJSON') return undefined; // not a thenable, not JSON-special
                if (assigned.has(key)) return assigned.get(key);
                const full = `${path}.${key}`;
                if (full in answers) return answers[full];
                if (key === 'prototype') return make(full);
                return make(full);
            },
            set(_t, key, value) {
                log.push(['set', `${path}.${String(key)}`, summarise(value)]);
                assigned.set(key, value);
                return true;
            },
            has(_t, key) { return key !== 'then'; },
            apply(_t, _this, args) {
                log.push(['call', path, summarise(args)]);
                const answer = answers[`${path}()`];
                return typeof answer === 'function' ? answer(...args) : answer;
            },
            construct(_t, args) {
                log.push(['new', path, summarise(args)]);
                const answer = answers[`new ${path}`];
                return typeof answer === 'function' ? answer(...args) : make(`${path}#${++instances}`);
            }
        });
        cache.set(path, proxy);
        return proxy;
    };

    return make;
}
