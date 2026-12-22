/**
 * Zero-dependency Node 22+ fallback runner for the frontend campaign Vitest suites
 * when node_modules/vitest is not installed in the current checkout.
 *
 * Usage (from repo root):
 *   node .agents/skills/campaign-tests/scripts/run-frontend-node.mjs
 */
import assert from 'node:assert/strict';
import module from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const tests = [];
let currentSuite = '';

function makeMatchers(actual, negated = false) {
    const check = (cond, msg) => {
        if (negated ? cond : !cond) {
            throw new assert.AssertionError({ message: msg, actual });
        }
    };
    return {
        get not() {
            return makeMatchers(actual, !negated);
        },
        toBe(expected) {
            check(Object.is(actual, expected), `Expected ${JSON.stringify(actual)} ${negated ? 'not ' : ''}to be ${JSON.stringify(expected)}`);
        },
        toEqual(expected) {
            const norm = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
            let eq = false;
            try {
                assert.deepStrictEqual(norm(actual), norm(expected));
                eq = true;
            } catch {
                eq = false;
            }
            check(eq, `Expected ${JSON.stringify(actual)} ${negated ? 'not ' : ''}to equal ${JSON.stringify(expected)}`);
        },
        toBeDefined() {
            check(actual !== undefined, `Expected value ${negated ? 'not ' : ''}to be defined`);
        },
        toBeUndefined() {
            check(actual === undefined, `Expected value ${negated ? 'not ' : ''}to be undefined`);
        },
        toBeNull() {
            check(actual === null, `Expected value ${negated ? 'not ' : ''}to be null`);
        },
        toBeTruthy() {
            check(Boolean(actual), `Expected value ${negated ? 'not ' : ''}to be truthy`);
        },
        toBeFalsy() {
            check(!actual, `Expected value ${negated ? 'not ' : ''}to be falsy`);
        },
        toMatch(re) {
            check(re.test(String(actual)), `Expected ${JSON.stringify(actual)} to match ${re}`);
        },
        toThrow(re) {
            let threw = false;
            let msg = '';
            try { actual(); } catch (e) { threw = true; msg = e && e.message ? e.message : String(e); }
            check(threw && (!re || re.test(msg)), `Expected function to throw ${re ?? ''}`);
        },
        toHaveLength(len) {
            check(actual != null && actual.length === len, `Expected length ${len}, got ${actual?.length}`);
        },
        toContain(item) {
            const ok = typeof actual === 'string' ? actual.includes(item) : Array.isArray(actual) && actual.includes(item);
            check(ok, `Expected ${JSON.stringify(actual)} ${negated ? 'not ' : ''}to contain ${JSON.stringify(item)}`);
        },
        toBeGreaterThan(n) {
            check(actual > n, `Expected ${actual} > ${n}`);
        },
        toBeGreaterThanOrEqual(n) {
            check(actual >= n, `Expected ${actual} >= ${n}`);
        },
        toBeLessThan(n) {
            check(actual < n, `Expected ${actual} < ${n}`);
        },
        toBeLessThanOrEqual(n) {
            check(actual <= n, `Expected ${actual} <= ${n}`);
        },
        toBeCloseTo(expected, digits = 2) {
            const diff = Math.abs(actual - expected);
            check(diff < Math.pow(10, -digits) / 2, `Expected ${actual} to be close to ${expected}`);
        },
        rejects: {
            async toThrow(re) {
                let threw = false;
                let errMsg = '';
                try {
                    await actual;
                } catch (e) {
                    threw = true;
                    errMsg = e && e.message ? e.message : String(e);
                }
                if (!threw) throw new assert.AssertionError({ message: 'Expected promise to reject' });
                if (re instanceof RegExp && !re.test(errMsg)) {
                    throw new assert.AssertionError({ message: `Rejection "${errMsg}" did not match ${re}` });
                }
            },
        },
    };
}

globalThis.__vitestShim = {
    describe(name, fn) {
        const prev = currentSuite;
        currentSuite = prev ? `${prev} > ${name}` : name;
        fn();
        currentSuite = prev;
    },
    it(name, fn) {
        tests.push({ suite: currentSuite, name, fn });
    },
    expect(actual) {
        return makeMatchers(actual, false);
    },
};

module.registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'vitest') {
            return { url: 'data:text/javascript,export const { describe, it, expect } = globalThis.__vitestShim;', shortCircuit: true };
        }
        if (specifier === './campaignTestLoader' && context.parentURL) {
            const dir = path.dirname(fileURLToPath(context.parentURL));
            return { url: pathToFileURL(path.join(dir, 'campaignTestLoader.ts')).href, shortCircuit: true };
        }
        return nextResolve(specifier, context);
    },
});

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const files = [
    'tests/client/campaignZipCsv.test.ts',
    'tests/client/campaignsHub.test.ts',
    'tests/client/campaignPlay.test.ts',
];

for (const f of files) {
    await import(pathToFileURL(path.join(repoRoot, f)).href);
}

let passed = 0;
let failed = 0;
for (const t of tests) {
    try {
        await t.fn();
        passed++;
        console.log(`  ok   [${t.suite}] ${t.name}`);
    } catch (err) {
        failed++;
        console.error(`  FAIL [${t.suite}] ${t.name}`);
        console.error(`       ${err && err.message ? err.message : err}`);
    }
}

console.log(`\nFrontend campaign tests: ${passed}/${passed + failed} passed${failed ? ` (${failed} FAILED)` : ''}`);
process.exit(failed ? 1 : 0);
