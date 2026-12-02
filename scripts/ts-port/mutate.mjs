#!/usr/bin/env node
// Saved mutation lists for the comparison tests (TYPESCRIPT_CLIENT_PLAN.md, section 5: the test-dependability
// audit). One JSON per test file in tests/client/mutations/:
//
//   { "test": "tests/client/power.compare.test.ts",
//     "mutations": [ { "label": "...", "kind": "bug" | "refactor" | "equivalent",
//                      "file": "source/public/client-ts/power.ts", "old": "exact text", "new": "replacement",
//                      "note": "optional: why it is a refactor / equivalent" } ] }
//
// `old` must occur exactly once in `file` (`"occurrence": n` picks the n-th, 1-based, when it can't be unique).
// A change in several places (a rename with its call sites, an inlined or split helper) uses
// `"edits": [{ "file", "old", "new", "all"?: true, "occurrence"?: n }, ...]` instead of file/old/new, applied in
// order as ONE mutation; `"all": true` replaces every occurrence (at least one must exist).
// Kinds and what each must do:
//   bug         a real behaviour change: CAUGHT (test fails) in every mode run.
//   refactor    an internal-only change (another lookup, another call order between collaborators, an extra
//               query): MISSED (test passes) in boundary mode. Strict mode usually catches it (shown, not judged).
//   equivalent  changes nothing observable at all (kept as a record): MISSED in every mode.
//
// Usage (repo root, Node on PATH):
//   node scripts/ts-port/mutate.mjs tests/client/mutations/power.compare.json [more.json] [--mode boundary|strict|both] [--only substring]
// Each mutation is applied alone, only its test file runs (`vitest run <test>`, FV_LOG_MODE=strict for strict),
// the source is restored from memory and checked byte-for-byte. A baseline run per mode comes first and must pass.
// Prints one line per mutation and mode, then a summary; exits 1 if anything did not do what its kind says.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const modeArg = opt('--mode', 'both');
const only = opt('--only', '');
const modes = modeArg === 'both' ? ['boundary', 'strict'] : [modeArg];
if (!args.length) { console.error('usage: mutate.mjs LIST.json [...] [--mode boundary|strict|both] [--only substring]'); process.exit(2); }

const originals = new Map();
const restoreAll = () => { for (const [f, text] of originals) writeFileSync(f, text); };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { restoreAll(); process.exit(130); });

function runTest(test, mode) {
    const env = { ...process.env };
    if (mode === 'strict') env.FV_LOG_MODE = 'strict'; else delete env.FV_LOG_MODE;
    const r = spawnSync('npx', ['vitest', 'run', test], { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const tail = (r.stdout + r.stderr).split('\n').filter((l) => /Tests\s+\d|FAIL|Error:/.test(l)).slice(0, 3).join(' | ');
    return { passed: r.status === 0, tail };
}

function locate(text, m) {
    const n = m.occurrence ?? 1;
    let at = -1;
    for (let k = 0; k < n; k++) { at = text.indexOf(m.old, at + 1); if (at < 0) return -1; }
    if (m.occurrence === undefined && text.indexOf(m.old, at + 1) >= 0) return -2;
    return at;
}

let unexpected = 0;
const summary = [];
for (const listPath of args) {
    const list = JSON.parse(readFileSync(listPath, 'utf8'));
    const muts = list.mutations.filter((m) => !only || m.label.includes(only));
    console.log(`== ${list.test} (${muts.length} mutations, modes: ${modes.join(', ')})`);
    for (const mode of modes) {
        const base = runTest(list.test, mode);
        if (!base.passed) { console.log(`   BASELINE FAILS in ${mode}: ${base.tail}`); unexpected++; continue; }
    }
    const counts = {};
    for (const m of muts) {
        const edits = m.edits ?? [{ file: m.file, old: m.old, new: m.new, occurrence: m.occurrence }];
        const texts = new Map();
        let problem = '';
        for (const e of edits) {
            const text = texts.get(e.file) ?? readFileSync(e.file, 'utf8');
            if (!originals.has(e.file)) originals.set(e.file, text);
            if (e.all) {
                if (!text.includes(e.old)) { problem = 'NOT FOUND'; break; }
                texts.set(e.file, text.split(e.old).join(e.new));
            } else {
                const at = locate(text, e);
                if (at < 0) { problem = at === -1 ? 'NOT FOUND' : 'NOT UNIQUE'; break; }
                texts.set(e.file, text.slice(0, at) + e.new + text.slice(at + e.old.length));
            }
        }
        const cells = [];
        try {
            if (problem) { console.log(`   ${problem}  ${m.label}`); unexpected++; continue; }
            for (const [f, text] of texts) writeFileSync(f, text);
            for (const mode of modes) {
                const r = runTest(list.test, mode);
                const caught = !r.passed;
                const want = m.kind === 'bug' ? true : (m.kind === 'equivalent' || mode === 'boundary') ? false : null;
                const ok = want === null || want === caught;
                if (!ok) unexpected++;
                const key = `${m.kind}/${mode}`;
                counts[key] ??= { caught: 0, missed: 0 };
                counts[key][caught ? 'caught' : 'missed']++;
                cells.push(`${mode}:${caught ? 'CAUGHT' : 'MISSED'}${ok ? '' : '(!)'}`);
            }
        } finally {
            for (const [f, text] of originals) {
                writeFileSync(f, text);
                if (readFileSync(f, 'utf8') !== text) { console.error(`RESTORE FAILED: ${f}`); process.exit(3); }
            }
            originals.clear();
        }
        console.log(`   ${m.kind.padEnd(10)} ${cells.join('  ').padEnd(40)} ${m.label}`);
    }
    for (const [key, c] of Object.entries(counts)) summary.push(`${list.test.split('/').pop()} ${key}: ${c.caught} caught, ${c.missed} missed`);
}
console.log('\n' + summary.join('\n'));
console.log(unexpected ? `\n${unexpected} result(s) not as the kind says (marked (!))` : '\nall as expected');
process.exit(unexpected ? 1 : 0);
