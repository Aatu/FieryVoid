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

/** A class method passed as a value (`X.prototype.m` handed to a callback): named in TS, anonymous in legacy's assigned
 *  `X.prototype.m = function () {}`. Its name is not an outcome (classes batch 6: CloakingDevice.getDetectionRating). */
function isClassMethod(fn: Any): boolean {
    return !Object.prototype.hasOwnProperty.call(fn, 'prototype') && !!fn.name && Function.prototype.toString.call(fn).startsWith(fn.name + '(');
}

/** Plain, comparable summary of a value passed to or set on a recorder. */
export function summarise(value: unknown, depth = 0): unknown {
    const path = recorderPath(value);
    if (path) return `<${path}>`;
    if (value === null || value === undefined || typeof value !== 'object') {
        return typeof value === 'function' ? `fn:${isClassMethod(value) ? 'anonymous' : (value as Any).name || 'anonymous'}` : value;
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

// ── Boundary and strict comparison (the test-dependability audit, .claude/skills/ts-port/SKILL.md section 5) ──
//
// Worlds still RECORD every call (guards keep counting queries); a policy decides what is COMPARED.
// - strict: the whole log, entry by entry (today's behaviour; areas still ported 1:1).
// - boundary: outcomes plus the calls that LEAVE the code under test. Calls the policy declares as queries
//   (lookups whose answers feed the code, e.g. `shipManager.systems.getSystem`) are dropped: their effect
//   shows in the results, state and DOM the test compares anyway. Everything not declared a query is kept,
//   so a refactor that adds an unlisted lookup fails loudly (fix: declare it) and a new effect never hides.
//   The kept calls stay in order by default: what a page does first is usually observable (an effect before
//   or after the redraw event). `order: 'channel'` relaxes that to the order within each collaborator (by
//   default the path's first segment) between markers (the scenario's own entries, e.g. `step`), for areas
//   whose collaborators are independent of each other.
// `FV_LOG_MODE=strict` in the environment forces strict everywhere (the mutation runner uses it to run a
// boundary test both ways).

export type LogMode = 'strict' | 'boundary';
/** A path matcher: a string matches that path and every path below it (`a` matches `a`, `a.b`, `a#2`); a
 * RegExp is tested against the full path; a function decides. */
export type PathMatcher = string | RegExp | ((path: string) => boolean);

export interface LogPolicy {
    mode: LogMode;
    /** Calls dropped in boundary mode. Keep this a list of lookups: anything with an effect stays out. */
    queries?: PathMatcher[];
    /** Heads of the scenario's own entries (`['step', ...]`): kept, and they end a segment. Default `['step']`. */
    markers?: string[];
    /** 'total' (default): the kept calls in their order. 'channel': order only within each collaborator. */
    order?: 'total' | 'channel';
    /** With order 'channel': the collaborator a call belongs to. Default: the first path segment. */
    channel?: (path: string) => string;
}

/** The usual query verbs at the end of a path (`.getSystem`, `.isDestroyed`, `.hasCritical`...). A
 * convenience for `queries`: check the list it covers against the collaborator's code once. */
export const QUERY_VERBS = /(^|\.)(get|is|has|can|should|find|calculate|count|check)[A-Z0-9_]\w*$/;

export function matchesPath(matchers: readonly PathMatcher[], path: string): boolean {
    return matchers.some((m) => {
        if (typeof m === 'function') return m(path);
        if (m instanceof RegExp) return m.test(path);
        return path === m || path.startsWith(m + '.') || path.startsWith(m + '#');
    });
}

/** The mode in force: the policy's, unless FV_LOG_MODE=strict forces strict. */
export function effectiveMode(policy: LogPolicy): LogMode {
    return process.env.FV_LOG_MODE === 'strict' ? 'strict' : policy.mode;
}

const RECORDER_KINDS = new Set(['call', 'new', 'set']);

/** What a policy compares of a log: the log itself in strict mode; in boundary mode, without queries (and
 * with order 'channel', each segment's calls grouped by channel, stable, so the order within one stays). */
export function compareView(log: readonly unknown[], policy: LogPolicy): unknown[] {
    if (effectiveMode(policy) === 'strict') return [...log];
    const queries = policy.queries ?? [];
    const markers = new Set(policy.markers ?? ['step']);
    const channel = policy.order === 'channel' ? (policy.channel ?? ((path: string) => path.split(/[.#]/)[0]!)) : () => '';
    const out: unknown[] = [];
    let segment: Array<{ ch: string; entry: unknown }> = [];
    const flush = () => {
        const order = [...new Set(segment.map((s) => s.ch))];
        for (const ch of order) for (const s of segment) if (s.ch === ch) out.push(s.entry);
        segment = [];
    };
    for (const entry of log) {
        const e = entry as Any[];
        const head = Array.isArray(e) ? e[0] : undefined;
        let path: string | undefined;
        if (typeof head === 'string' && !markers.has(head)) {
            path = RECORDER_KINDS.has(head) && typeof e[1] === 'string' ? e[1] : head;
        }
        if (path === undefined) { flush(); out.push(entry); continue; }
        // A set changes a collaborator's state: always an effect, never a query.
        if (head !== 'set' && matchesPath(queries, path)) continue;
        segment.push({ ch: channel(path), entry });
    }
    flush();
    return out;
}
