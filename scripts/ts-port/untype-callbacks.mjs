#!/usr/bin/env node
// Types track session 20 (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): drop `: Any` from callback parameters where
// TypeScript infers a real type from the receiver (`gamedata.ships.forEach(function (ship: Any) ...)`).
//
//   node scripts/ts-port/untype-callbacks.mjs [--dry] [--files a.ts,b.ts] [--report FILE]
//   (--report: one line per candidate, removed or kept and why, plus the call's receiver and where its root is
//    declared, tab-separated: `recv=<expr>  origin=<declaration>`; types session 22, to rank what to type next)
//
// A candidate is a plain identifier parameter (not `this`, not optional, no default, not a rest or destructured
// parameter) annotated exactly `Any`, of a function or arrow written directly as an argument of a call or `new`.
// The loop, with the compiler as the check:
//   1. remove the annotation from every candidate still in play, and put a temporary probe into each such callback,
//      on the same line (so line numbers stay put): `let __anyProbeN: unknown extends typeof x ? 'ANYPROBE' : 0 = 0;`
//      at the start of a block body (expression bodies become `{ probes; return (expr); }` for the probe run only).
//      The probe fails exactly when `x` infers to `any` or `unknown`: a call on an `any` receiver gives a
//      noImplicitAny error (TS7006), but a typed receiver of `any` elements (`Any[]`.forEach) gives none, so without
//      the probe the count would drop only because annotations vanished;
//   2. run tsc on both tsconfigs (client and tests);
//   3. a probe error puts back that parameter's annotation; any other error puts back every candidate of the
//      innermost still-changed callback whose range holds the error (else of the innermost call holding it);
//      an error outside every candidate stops the run and is printed;
//   4. repeat until clean; then write the files without probes and check once more.
// The only text removed is the `: Any` itself, so the emitted JS stays byte-identical. --dry restores the original
// files at the end.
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
        if (e.isDirectory()) { if (e.name !== 'dist' && e.name !== 'node_modules') yield* tsFiles(full); }
        else if (e.name.endsWith('.ts') && !e.name.endsWith('.d.ts')) yield full;
    }
}

const isAny = (p) => {
    const t = p.typeAnnotation?.typeAnnotation;
    return t && t.type === 'TSTypeReference' && t.typeName?.type === 'Identifier' && t.typeName.name === 'Any' && !t.typeArguments;
};

// The call's receiver (`R.forEach(cb)` -> R; `$.each(R, cb)` -> R; `f(cb)` -> f) and where its root identifier is
// declared: the nearest enclosing parameter / variable / function of that name (its annotation, else its
// initialiser), `this`, or a global. Syntactic only (this TypeScript has no JS compiler API): a report for ranking.
const ARRAYISH = new Set(['forEach', 'map', 'filter', 'find', 'findIndex', 'some', 'every', 'reduce', 'sort', 'flatMap', 'findLast']);
function receiverOf(src, call, stack) {
    const text = (n) => src.slice(n.start, n.end).replace(/\s+/g, ' ');
    const callee = call.callee;
    let recv = callee, kind = 'call';
    if (callee.type === 'MemberExpression' && !callee.computed) {
        const obj = callee.object, prop = callee.property.name;
        if ((obj.type === 'Identifier' && (obj.name === '$' || obj.name === 'jQuery')) && prop === 'each' && call.arguments[0]) {
            recv = call.arguments[0]; kind = '$.each';
        } else { recv = obj; kind = '.' + prop; }
    }
    let root = recv;
    for (;;) {
        if (root.type === 'MemberExpression') root = root.object;
        else if (root.type === 'CallExpression') root = root.callee;
        else if (root.type === 'ChainExpression' || root.type === 'TSNonNullExpression' || root.type === 'TSAsExpression' || root.type === 'ParenthesizedExpression') root = root.expression;
        else break;
    }
    let origin;
    if (root.type === 'ThisExpression') origin = 'this';
    else if (root.type !== 'Identifier') origin = 'expr ' + root.type;
    else origin = declOf(src, root.name, stack) || 'global ' + root.name;
    return { text: text(recv).slice(0, 80), kind, origin };
}
function declOf(src, name, stack) {
    const ann = (id) => id.typeAnnotation ? src.slice(id.typeAnnotation.start, id.typeAnnotation.end).replace(/^:\s*/, '').replace(/\s+/g, ' ') : null;
    const fromDeclarators = (decl) => {
        for (const d of decl.declarations || []) {
            if (d.id.type === 'Identifier' && d.id.name === name) {
                const a = ann(d.id);
                return `${decl.kind} ${name}: ` + (a || (d.init ? '= ' + src.slice(d.init.start, d.init.end).replace(/\s+/g, ' ').slice(0, 50) : '(none)'));
            }
        }
        return null;
    };
    for (let i = stack.length - 1; i >= 0; i--) {
        const n = stack[i];
        if (/Function/.test(n.type)) {
            for (const p of n.params || []) {
                const id = p.type === 'AssignmentPattern' ? p.left : p;
                if (id.type === 'Identifier' && id.name === name) return `param ${name}: ${ann(id) || '(none)'}`;
            }
        }
        if ((n.type === 'ForOfStatement' || n.type === 'ForInStatement') && n.left.type === 'VariableDeclaration') {
            const r = fromDeclarators(n.left);
            if (r) return r.replace(/^(\w+)/, `$1 (${n.type === 'ForOfStatement' ? 'for-of' : 'for-in'} ` + src.slice(n.right.start, n.right.end).replace(/\s+/g, ' ').slice(0, 40) + ')');
        }
        const body = n.type === 'Program' || n.type === 'BlockStatement' ? n.body : null;
        for (const st of body || []) {
            const d = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
            if (!d) continue;
            if (d.type === 'VariableDeclaration') { const r = fromDeclarators(d); if (r) return r; }
            if (d.type === 'FunctionDeclaration' && d.id?.name === name) return `function ${name}`;
        }
    }
    return null;
}

// Collect candidates per file.
const files = new Map(); // full -> {src, cands: [{id, name, annStart, annEnd, cb}]}, cb = {fnStart, fnEnd, body, block, callStart, callEnd}
let nextId = 0;
for (const full of tsFiles(TS_DIR)) {
    const rel = path.relative(TS_DIR, full);
    if (onlyFiles && !onlyFiles.has(rel)) continue;
    const src = fs.readFileSync(full, 'utf8');
    const ast = parseAst(src, { lang: 'ts' }, rel);
    const cands = [];
    const stack = []; // ancestors, for the receiver's declaration lookup
    const visit = (node) => {
        if (!node || typeof node.type !== 'string') return;
        stack.push(node);
        try { visitInner(node); } finally { stack.pop(); }
    };
    const visitInner = (node) => {
        if ((node.type === 'CallExpression' || node.type === 'NewExpression') && node.arguments) {
            for (const arg of node.arguments) {
                if (arg.type !== 'FunctionExpression' && arg.type !== 'ArrowFunctionExpression') continue;
                const block = arg.body.type === 'BlockStatement';
                // an expression body may be parenthesised (`=> ({...})`), and the parser drops the parentheses:
                // take the text from after `=>` to the end of the arrow instead
                const body = block ? arg.body : { start: src.lastIndexOf('=>', arg.body.start) + 2, end: arg.end };
                const cb = { fnStart: arg.start, fnEnd: arg.end, body, block,
                    callStart: node.start, callEnd: node.end, cands: [], recv: receiverOf(src, node, stack) };
                for (const p of arg.params) {
                    if (p.type !== 'Identifier' || p.name === 'this' || p.optional || !isAny(p)) continue;
                    if (src.slice(p.typeAnnotation.start, p.typeAnnotation.end).replace(/\s+/g, '') !== ':Any') continue;
                    const c = { id: nextId++, name: p.name, annStart: p.typeAnnotation.start, annEnd: p.typeAnnotation.end, cb, rel };
                    cb.cands.push(c);
                    cands.push(c);
                }
            }
        }
        for (const k of Object.keys(node)) {
            const v = node[k];
            if (Array.isArray(v)) v.forEach(visit);
            else if (v && typeof v === 'object' && typeof v.type === 'string') visit(v);
        }
    };
    visit(ast.program ?? ast);
    if (cands.length) files.set(full, { src, rel, cands });
}

const all = [...files.values()].flatMap((f) => f.cands);
const dropped = new Set(all.map((c) => c.id));
const why = new Map(); // candidate id -> what put its annotation back
console.log(`candidates: ${all.length} in ${files.size} files`);

// Build a file's text: dropped annotations removed, optional probes. Returns {text, map}, where map translates
// output offsets: a list of [outStart, outEnd, kind, ref] spans (probes and callback/call ranges).
function build(f, probes) {
    const edits = []; // [pos, deleteLen, insertText, tag]
    const cbs = new Set();
    for (const c of f.cands) {
        if (!dropped.has(c.id)) continue;
        edits.push([c.annStart, c.annEnd - c.annStart, '', null]);
        cbs.add(c.cb);
    }
    if (probes) {
        for (const cb of cbs) {
            const live = cb.cands.filter((c) => dropped.has(c.id));
            const probeText = (c) => `let __anyProbe${c.id}: unknown extends typeof ${c.name} ? 'ANYPROBE' : 0 = 0; `;
            if (cb.block) {
                live.forEach((c) => edits.push([cb.body.start + 1, 0, ' ' + probeText(c), c]));
            } else {
                edits.push([cb.body.start, 0, '{ ', null]);
                live.forEach((c) => edits.push([cb.body.start, 0, probeText(c), c]));
                edits.push([cb.body.start, 0, 'return (', null]);
                edits.push([cb.body.end, 0, '); }', null]);
            }
        }
    }
    edits.sort((a, b) => a[0] - b[0]); // stable: same-position inserts keep push order
    let out = '';
    let pos = 0;
    const probeSpans = [];
    const segs = []; // verbatim source copies: [outStart, outEnd, inStart]
    const copy = (to) => { segs.push([out.length, out.length + (to - pos), pos]); out += f.src.slice(pos, to); };
    for (const [p, del, ins, tag] of edits) {
        copy(p);
        if (tag) probeSpans.push([out.length, out.length + ins.length, tag]);
        out += ins;
        pos = p + del;
    }
    copy(f.src.length);
    // an output offset back to a source offset (inside inserted text: the end of the copy before it)
    const toIn = (o) => {
        let r = 0;
        for (const [os, oe, is] of segs) { if (os > o) break; r = o < oe ? is + (o - os) : is + (oe - os); }
        return r;
    };
    return { text: out, probeSpans, toIn };
}

function lineStarts(s) { const r = [0]; for (let i = 0; i < s.length; i++) if (s[i] === '\n') r.push(i + 1); return r; }

const NODE = process.execPath;
const TSC = path.join(ROOT, 'node_modules/typescript/bin/tsc');
function typecheck() {
    const out = [];
    for (const p of ['tsconfig.json', 'tests/client/tsconfig.json']) {
        try { execFileSync(NODE, [TSC, '-p', p, '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }); }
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

const originals = new Map([...files].map(([full, f]) => [full, f.src]));
const restoreAll = () => { for (const [full, src] of originals) fs.writeFileSync(full, src); };
let ok = false;
try {
    for (let round = 1; ; round++) {
        const built = new Map();
        for (const [full, f] of files) { const b = build(f, true); built.set(full, b); fs.writeFileSync(full, b.text); }
        const errs = typecheck();
        const seen = new Set();
        let putBack = 0, probeHits = 0;
        const unmapped = [];
        const roundDropped = new Set(dropped); // targets are chosen from the round's start state
        const codes = new Map();
        for (const e of errs) {
            const key = `${e.file}:${e.line}:${e.col}:${e.msg}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const b = e.file && built.get(e.file);
            if (!b) { unmapped.push(e); continue; }
            const off = lineStarts(b.text)[e.line - 1] + e.col - 1;
            const probe = b.probeSpans.find(([s, en]) => off >= s && off < en);
            if (probe) { if (dropped.delete(probe[2].id)) { putBack++; probeHits++; why.set(probe[2].id, 'any/unknown (probe)'); } continue; }
            const inOff = b.toIn(off);
            const f = files.get(e.file);
            codes.set(e.code, (codes.get(e.code) || 0) + 1);
            const live = (cb) => cb.cands.some((c) => roundDropped.has(c.id));
            const cbsOf = [...new Set(f.cands.map((c) => c.cb))].filter(live);
            let target = cbsOf.filter((cb) => inOff >= cb.fnStart && inOff < cb.fnEnd).sort((a, b) => (a.fnEnd - a.fnStart) - (b.fnEnd - b.fnStart))[0];
            if (!target) target = cbsOf.filter((cb) => inOff >= cb.callStart && inOff < cb.callEnd).sort((a, b) => (a.callEnd - a.callStart) - (b.callEnd - b.callStart))[0];
            if (!target) { unmapped.push(e); continue; }
            for (const c of target.cands) if (dropped.delete(c.id)) { putBack++; why.set(c.id, e.code); }
        }
        console.log(`round ${round}: ${seen.size} errors, ${putBack} annotations put back (${probeHits} by probe), ${dropped.size} still dropped; codes ${[...codes].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ')}`);
        if (unmapped.length) {
            console.log('errors outside every candidate (fix by hand or exclude the file):');
            for (const e of unmapped.slice(0, 20)) console.log('  ' + (e.file ? `${path.relative(ROOT, e.file)}(${e.line},${e.col}) ${e.code} ` : '') + e.msg);
            process.exitCode = 1;
            break;
        }
        if (!seen.size) {
            for (const [full, f] of files) fs.writeFileSync(full, build(f, false).text);
            const final = typecheck();
            if (final.length) { console.log('final check failed:'); final.slice(0, 20).forEach((e) => console.log('  ' + e.msg)); process.exitCode = 1; break; }
            ok = true;
            break;
        }
        if (!putBack) { console.log('no progress; stopping'); process.exitCode = 1; break; }
    }
} finally {
    if (!ok || dry) restoreAll();
}
if (ok) {
    const perFile = [...files.values()].map((f) => [f.rel, f.cands.filter((c) => dropped.has(c.id)).length, f.cands.length]).filter(([, n]) => n);
    perFile.sort((a, b) => b[1] - a[1]);
    console.log(`removed ${dropped.size} of ${all.length} callback annotations${dry ? ' (dry run, files restored)' : ''}`);
    for (const [rel, n, t] of perFile.slice(0, 15)) console.log(`  ${rel}: ${n}/${t}`);
    const reasons = new Map();
    for (const r of why.values()) reasons.set(r, (reasons.get(r) || 0) + 1);
    console.log('kept: ' + [...reasons].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') + ' (TS7006: untyped receiver)');
    const ri = args.indexOf('--report');
    if (ri >= 0) {
        const lines = all.map((c) => {
            const f = [...files.values()].find((x) => x.rel === c.rel);
            const line = f.src.slice(0, c.annStart).split('\n').length;
            return `${c.rel}:${line} ${c.name} ${dropped.has(c.id) ? 'REMOVED' : 'kept: ' + why.get(c.id)}\trecv=${c.cb.recv.text} ${c.cb.recv.kind}\torigin=${c.cb.recv.origin}`;
        });
        fs.writeFileSync(args[ri + 1], lines.join('\n') + '\n');
    }
}
