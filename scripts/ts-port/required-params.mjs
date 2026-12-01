#!/usr/bin/env node
// Types track session 24 (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): drop the converter's needless `?` from parameters.
//
//   node scripts/ts-port/required-params.mjs [--dry] [--files a.ts,b.ts] [--report FILE]
//
// The converter made trailing parameters optional (`x?: Any`) so legacy calls with fewer arguments compile. A
// parameter after an optional one can't be typed alone (TS wants optional parameters last), so the harvest skips
// those. This script makes a LEADING run of a function's optional parameters required where that is legal:
//   1. candidates: each function / method / arrow with a body in client-ts (not types/, not .d.ts) whose parameters
//      end in a run of plain optional identifiers (`x?: T`, no default, not destructured, not `this`);
//   2. a parameter whose body visibly guards it is kept optional, and so is every one after it (the run must stay
//      a suffix): `x === undefined` / `== null` / `!== undefined` ..., `typeof x`, `x ||`, `x ??`, `x &&`,
//      `x ?` (ternary), `x?.`, `!x`, `if (x)`, `x ||=` / `x ??=`; a body that reads `arguments` keeps them all.
//      Calls through untyped `window.*` / `any` receivers are not checked, so a guard is the sign that some caller
//      omits the argument;
//   3. remove the `?` from the rest and run tsc on both tsconfigs. A TS2554/TS2555 "Expected N arguments, but got
//      M" error points at the callee's name: put the `?` back on parameter M onwards of every candidate of that name
//      (a name clash puts back too much, never too little). Any other error inside a candidate's parameter list or
//      at a reference to its name puts back that candidate's whole run; an error that maps to nothing stops the run;
//   4. repeat until clean, then check once more.
// Only `?` characters are removed, so the emitted JS stays byte-identical. --dry restores the files at the end.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseAst } from 'rolldown/parseAst';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const TS_DIR = path.join(ROOT, 'source/public/client-ts');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const onlyFiles = (() => { const i = args.indexOf('--files'); return i < 0 ? null : new Set(args[i + 1].split(',')); })();

function* tsFiles(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) { if (!['dist', 'node_modules', 'types'].includes(e.name)) yield* tsFiles(full); }
        else if (/\.tsx?$/.test(e.name) && !e.name.endsWith('.d.ts')) yield full;
    }
}

const esc = (s) => s.replace(/[$]/g, '\\$');
function guarded(body, name) {
    const N = `(?<![\\w$.])${esc(name)}(?![\\w$])`;
    const pats = [
        `${N}\\s*[!=]==?\\s*(undefined|null|void 0)`, `(undefined|null)\\s*[!=]==?\\s*${N}`,
        `typeof\\s*\\(?\\s*${N}`, `${N}\\s*(\\|\\||\\?\\?|&&)`, `${N}\\s*\\?(?!\\?)`, `!\\s*${N}(?!\\s*[.\\[(=])`,
        `if\\s*\\(\\s*${N}\\s*\\)`, `(\\|\\||&&|\\?)\\s*${N}\\s*[)?:;,]`,
    ];
    return pats.some((p) => new RegExp(p).test(body));
}

// Collect candidates.
const files = new Map(); // full -> {rel, src, cands}
const all = [];
let nextId = 0;
const skipped = { guard: 0, args: 0 };
for (const full of tsFiles(TS_DIR)) {
    const rel = path.relative(TS_DIR, full);
    if (onlyFiles && !onlyFiles.has(rel)) continue;
    const src = fs.readFileSync(full, 'utf8');
    const ast = parseAst(src, { lang: full.endsWith('x') ? 'tsx' : 'ts' }, rel);
    const cands = [];
    const visit = (node, nameHint, cls) => {
        if (!node || typeof node.type !== 'string') return;
        const isFn = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type);
        if (isFn && node.body) {
            const name = node.id?.name || nameHint || null;
            const params = node.params.filter((p) => !(p.type === 'Identifier' && p.name === 'this'));
            let first = params.length;
            while (first > 0 && params[first - 1].type === 'Identifier' && params[first - 1].optional) first--;
            if (first < params.length) {
                const body = src.slice(node.body.start, node.body.end);
                const run = [];
                if (/(?<![\w$.])arguments(?![\w$])/.test(body)) skipped.args += params.length - first;
                else {
                    for (let i = first; i < params.length; i++) {
                        const p = params[i];
                        if (guarded(body, p.name)) { skipped.guard += params.length - i; break; }
                        const q = src.indexOf('?', p.start + p.name.length);
                        if (src.slice(p.start, p.start + p.name.length) !== p.name || !/^\s*$/.test(src.slice(p.start + p.name.length, q))) throw new Error(`${rel}: no ? at ${p.name}`);
                        run.push({ id: nextId++, name: p.name, index: node.params.indexOf(p) - (node.params[0]?.name === 'this' ? 1 : 0), q });
                    }
                }
                if (run.length) {
                    const c = { rel, fnName: name, run, paramsStart: node.params[0].start, paramsEnd: node.params[node.params.length - 1].end, fnStart: node.start };
                    for (const r of run) { r.cand = c; all.push(r); }
                    cands.push(c);
                }
            }
        }
        for (const [k, v] of Object.entries(node)) {
            if (k === 'parent') continue;
            let hint = null;
            if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') cls = node.id?.name || nameHint || cls;
            if (node.type === 'MethodDefinition' && node.kind === 'constructor') hint = cls;
            else if (node.type === 'MethodDefinition' || node.type === 'Property' || node.type === 'PropertyDefinition') hint = node.key?.name || node.key?.value;
            else if (node.type === 'VariableDeclarator') hint = node.id?.name;
            else if (node.type === 'AssignmentExpression') hint = node.left?.property?.name || node.left?.name;
            if (Array.isArray(v)) v.forEach((x) => visit(x, null, cls));
            else if (v && typeof v === 'object') visit(v, k === 'value' || k === 'init' || k === 'right' ? hint : null, cls);
        }
    };
    visit(ast, null, null);
    files.set(full, { rel, src, cands });
}

const dropped = new Set(all.map((r) => r.id));
const why = new Map();
const byName = new Map();
for (const r of all) if (r.cand.fnName) { const l = byName.get(r.cand.fnName) || []; l.push(r.cand); byName.set(r.cand.fnName, l); }
const uniq = (xs) => [...new Set(xs)];

function build(f) {
    const qs = f.cands.flatMap((c) => c.run).filter((r) => dropped.has(r.id)).map((r) => r.q).sort((a, b) => a - b);
    let out = '', at = 0;
    for (const q of qs) { out += f.src.slice(at, q); at = q + 1; }
    return out + f.src.slice(at);
}
// offsets in the built text -> offsets in the source: each removed `?` before the offset shifts it by one
function toSrc(f, off) {
    const qs = f.cands.flatMap((c) => c.run).filter((r) => dropped.has(r.id)).map((r) => r.q).sort((a, b) => a - b);
    let o = off;
    for (const q of qs) { if (q <= o) o++; else break; }
    return o;
}
function lineStarts(s) { const r = [0]; for (let i = 0; i < s.length; i++) if (s[i] === '\n') r.push(i + 1); return r; }

const NODE = process.execPath;
const TSC = path.join(ROOT, 'node_modules/typescript/bin/tsc');
function typecheck() {
    const out = [];
    for (const p of ['tsconfig.json', 'tests/client/tsconfig.json']) {
        try { execFileSync(NODE, [TSC, '-p', p, '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe', maxBuffer: 1 << 28 }); }
        catch (e) { out.push(e.stdout + e.stderr); }
    }
    const errs = [];
    for (const line of out.join('\n').split('\n')) {
        const m = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(line);
        if (m) errs.push({ file: path.resolve(ROOT, m[1]), line: +m[2], col: +m[3], code: m[4], msg: m[5] });
        else if (line.trim() && !line.startsWith(' ')) errs.push({ file: null, msg: line });
    }
    return errs;
}
const identAt = (text, off) => { const m = /^[\w$]+/.exec(text.slice(off)); return m ? m[0] : null; };
// the callee of a TS2554/TS2555 error and the number of arguments it got: `f(..)` / `o.f(..)` (the error is at `f`),
// `f.call(this, ..)` (at `call`: one argument less), `new a.B(..)` (at `new`), `super(..)` (the enclosing class's parent)
function calleeAt(text, off, msg) {
    let got = +(/got (\d+)/.exec(msg) || [])[1];
    let name = identAt(text, off);
    if (name === 'call' || name === 'apply') {
        const m = /([\w$]+)\s*\.\s*$/.exec(text.slice(Math.max(0, off - 200), off));
        if (m) { name = m[1]; if (name !== 'apply') got -= 1; }
    } else if (name === 'new') {
        const m = /^new\s+([\w$.]+)/.exec(text.slice(off));
        if (m) name = m[1].split('.').pop();
    } else if (name === 'super') {
        const before = text.slice(0, off);
        const all = [...before.matchAll(/class\s+[\w$]*\s*extends\s+([\w$.]+)/g)];
        if (all.length) name = all[all.length - 1][1].split('.').pop();
    }
    return { name, got };
}

const originals = new Map([...files].map(([full, f]) => [full, f.src]));
const restoreAll = () => { for (const [full, src] of originals) fs.writeFileSync(full, src); };
console.log(`candidates: ${all.length} parameters in ${uniq(all.map((r) => r.cand)).length} functions; kept for a guard ${skipped.guard}, for \`arguments\` ${skipped.args}`);
let ok = false;
try {
    for (let round = 1; ; round++) {
        const built = new Map();
        for (const [full, f] of files) { const b = build(f); built.set(full, b); fs.writeFileSync(full, b); }
        const errs = typecheck();
        const seen = new Set();
        const unmapped = [];
        let putBack = 0;
        const codes = new Map();
        const back = (r, reason) => { if (dropped.delete(r.id)) { putBack++; why.set(r.id, reason); } };
        for (const e of errs) {
            const key = `${e.file}:${e.line}:${e.col}:${e.msg}`;
            if (seen.has(key)) continue;
            seen.add(key);
            codes.set(e.code, (codes.get(e.code) || 0) + 1);
            const text = e.file && built.get(e.file);
            if (text === undefined) {
                // a test file: TS2554 at a callee name still maps by name
                if (e.file && /^TS255[45]$/.test(e.code)) {
                    const t = fs.readFileSync(e.file, 'utf8');
                    const { name, got } = calleeAt(t, lineStarts(t)[e.line - 1] + e.col - 1, e.msg);
                    const cs = byName.get(name) || [];
                    if (cs.length) { for (const c of cs) for (const r of c.run) if (r.index >= got) back(r, 'caller omits (tests)'); continue; }
                }
                unmapped.push(e); continue;
            }
            const f = files.get(e.file);
            const off = lineStarts(text)[e.line - 1] + e.col - 1;
            const name = identAt(text, off);
            if (/^TS255[45]$/.test(e.code)) {
                const { name, got } = calleeAt(text, off, e.msg);
                const cs = byName.get(name) || [];
                if (cs.length) { for (const c of cs) for (const r of c.run) if (r.index >= got) back(r, 'caller omits'); continue; }
            }
            const so = toSrc(f, off);
            const inParams = f.cands.find((c) => so >= c.paramsStart && so <= c.paramsEnd);
            if (inParams) { for (const r of inParams.run) back(r, e.code + ' in params'); continue; }
            const cs = name ? byName.get(name) || [] : [];
            if (cs.length && cs.some((c) => c.run.some((r) => dropped.has(r.id)))) { for (const c of cs) for (const r of c.run) back(r, e.code + ' at name'); continue; }
            // an argument now flagged (`undefined` passed on to a parameter made required): the enclosing call's callee
            if (e.code === 'TS2345') {
                let depth = 0, i = off - 1;
                for (; i >= 0; i--) { const ch = text[i]; if (ch === ')') depth++; else if (ch === '(') { if (!depth) break; depth--; } }
                const m = /([\w$]+)\s*$/.exec(text.slice(Math.max(0, i - 200), i));
                const cs2 = m ? byName.get(m[1]) || [] : [];
                if (cs2.length) { for (const c of cs2) for (const r of c.run) back(r, 'TS2345 argument'); continue; }
            }
            unmapped.push(e);
        }
        console.log(`round ${round}: ${seen.size} errors, ${putBack} put back, ${dropped.size} still removed; codes ${[...codes].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ')}`);
        if (unmapped.length) {
            console.log('errors that map to no candidate (fix by hand or exclude the file):');
            for (const e of unmapped.slice(0, 30)) console.log('  ' + (e.file ? `${path.relative(ROOT, e.file)}(${e.line},${e.col}) ${e.code} ` : '') + e.msg);
            process.exitCode = 1;
            break;
        }
        if (!seen.size) { ok = true; break; }
        if (!putBack) { console.log('no progress; stopping'); process.exitCode = 1; break; }
    }
} finally {
    if (!ok || dry) restoreAll();
}
if (ok) {
    const perFile = new Map();
    for (const r of all) { const p = perFile.get(r.cand.rel) || [0, 0]; p[1]++; if (dropped.has(r.id)) p[0]++; perFile.set(r.cand.rel, p); }
    console.log(`removed ${dropped.size} of ${all.length} \`?\`${dry ? ' (dry run, files restored)' : ''}`);
    for (const [rel, [n, t]] of [...perFile].sort((a, b) => b[1][0] - a[1][0]).slice(0, 15)) console.log(`  ${rel}: ${n}/${t}`);
    const reasons = new Map();
    for (const v of why.values()) reasons.set(v, (reasons.get(v) || 0) + 1);
    console.log('put back: ' + [...reasons].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
    const ri = args.indexOf('--report');
    if (ri >= 0) {
        const lines = all.map((r) => {
            const f = [...files.values()].find((x) => x.rel === r.cand.rel);
            const line = f.src.slice(0, r.q).split('\n').length;
            return `${r.cand.rel}:${line} ${r.cand.fnName || '(anon)'}(${r.name}) ${dropped.has(r.id) ? 'REMOVED' : 'kept: ' + why.get(r.id)}`;
        });
        fs.writeFileSync(args[ri + 1], lines.join('\n') + '\n');
    }
}
