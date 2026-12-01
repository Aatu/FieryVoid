#!/usr/bin/env node
// Types track session 25 (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): type `Any` parameters from the argument types their
// TypeScript callers pass.
//
//   node scripts/ts-port/caller-types.mjs OUT.json [--report FILE] [--any-args FILE] [--files a.ts,b.ts] [--names RE]
//
// TypeScript 7 (the native compiler) has no JS API, so the script asks tsc through probe types:
//   1. candidates: each named function / method / constructor with a body in client-ts (not types/, not .d.ts) and
//      its plain identifier parameters annotated exactly `Any` (`x: Any` / `x?: Any`; not `this`, rest, default or
//      destructured). Anonymous callbacks are left to untype-callbacks.mjs;
//   2. the candidates are split into LAYERS in which every function name occurs once (one parameter per name);
//   3. per layer, run A: each candidate annotation becomes a unique branded probe `__P_N` (an interface declared in a
//      temporary client-ts/__probe.d.ts). Every TS call site that resolves to the candidate fails with "Argument of
//      type 'X' is not assignable to parameter of type '__P_N'" (or "Property '__probe_N' is missing in type 'X'"),
//      which names the argument's type. An argument that is itself a probed parameter names `__P_M` (= `any`);
//   4. run B: every probe becomes `never`, the one type `any` is not assignable to. An "Argument of type 'any'"
//      error is mapped to its call syntactically (callee name + argument index; `f.call(this, ..)` shifts by one),
//      which is unambiguous because names are unique within the layer;
//   5. the files are restored exactly (compared after each run).
// A parameter gets a suggestion only when it has at least one typed caller, no caller passes `any` / `unknown` /
// another probe, and every argument type is a primitive (literals widened), `null`, a named type exported from
// client-ts (types/, model/, ...; imported by apply-types.mjs), a DOM type, or an array of one of those; a union of
// them is kept, with subtypes folded into their parents (Ship into ShipBlueprint, Weapon into ShipSystem) by the
// `extends` clauses. `undefined` is dropped from an optional parameter (it keeps its `?`); a required one that is
// passed `undefined` gets no suggestion.
// Not seen: calls through untyped (`any`) receivers such as `window.*` (not checked by tsc, so a parameter whose
// callers are all untyped gets nothing), still-legacy JS callers, calls on a line after `@ts-expect-error` /
// `@ts-ignore` and `.apply(..)` calls (both mark every candidate of that callee name `hidden`: no suggestion). The
// report's `calls=SEEN/NAMED` compares the calls seen with all calls of that name in client-ts, for review.
// OUT.json is apply-types.mjs input (one entry per suggestion, with `imports`); review it by name and signature first.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseAst } from 'rolldown/parseAst';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const TS_DIR = path.join(ROOT, 'source/public/client-ts');
const TSC = path.join(ROOT, 'node_modules/typescript/bin/tsc');
const PROBE_FILE = path.join(TS_DIR, '__probe.d.ts');
const args = process.argv.slice(2);
// --any-args FILE (types session 26): every `any` argument run B found, as `file:line:col <TAB> callee#param <TAB> the
// argument's source text` (up to the first top-level `,` or `)`), to rank what feeds `any` into typed-able parameters.
const anyArgs = [];
function argText(src, off) {
    let depth = 0, i = off;
    for (; i < src.length && i < off + 200; i++) {
        const ch = src[i];
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) { if (depth === 0) break; depth--; }
        else if (ch === ',' && depth === 0) break;
        else if (ch === '\n' && depth === 0) break;
    }
    return src.slice(off, i).replace(/\s+/g, ' ').trim();
}
const opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
if (!args[0] || args[0].startsWith('--')) { console.error('usage: caller-types.mjs OUT.json [--report FILE] [--any-args FILE] [--files a.ts,b.ts] [--names RE]'); process.exit(2); }
const onlyFiles = opt('--files') ? new Set(opt('--files').split(',')) : null;
const nameRe = opt('--names') ? new RegExp('^(?:' + opt('--names') + ')$') : null;

function* tsFiles(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) { if (!['dist', 'node_modules', 'types'].includes(e.name)) yield* tsFiles(full); }
        else if (/\.tsx?$/.test(e.name) && !e.name.endsWith('.d.ts')) yield full;
    }
}
function* allTs(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) { if (!['dist', 'node_modules'].includes(e.name)) yield* allTs(full); }
        else if (/\.tsx?$/.test(e.name)) yield full;
    }
}
const parse = (src, rel) => parseAst(src, { lang: rel.endsWith('x') ? 'tsx' : 'ts' }, rel);
const keyName = (k) => (!k ? null : k.type === 'Identifier' ? k.name : typeof k.value === 'string' ? k.value : null);
function lineOf(src, off) { let n = 1; for (let i = src.indexOf('\n'); i >= 0 && i < off; i = src.indexOf('\n', i + 1)) n++; return n; }

// Exported type names -> module (for imports), and `extends` parents (for folding unions).
const exported = new Map(); const parents = new Map();
for (const full of allTs(TS_DIR)) {
    const rel = path.relative(TS_DIR, full);
    if (rel.endsWith('.d.ts')) continue;
    const src = fs.readFileSync(full, 'utf8');
    for (const m of src.matchAll(/^export (?:declare )?(?:interface|type|class|abstract class) (\w+)/gm)) if (!exported.has(m[1])) exported.set(m[1], rel.replace(/\.tsx?$/, ''));
    for (const m of src.matchAll(/^(?:export )?(?:declare )?(?:interface|class) (\w+)(?:<[^>]*>)? extends ([\w, ]+?)\s*\{/gm)) parents.set(m[1], m[2].split(',').map((s) => s.trim()));
}
const ancestors = (t, seen = new Set()) => { for (const p of parents.get(t) || []) if (!seen.has(p)) { seen.add(p); ancestors(p, seen); } return seen; };
const DOM = /^(HTML\w*Element|SVG\w*Element|Element|Node|Document|Window|\w*Event|CanvasRenderingContext2D|DOMRect)$/;

// 1. Candidates.
const files = new Map(); // full -> {rel, src}
const cands = []; // {id, file, fn, name, idx, start, end, line, optional, params}
const namedCalls = new Map(); // callee name -> count of calls in client-ts
const hiddenNames = new Set();
for (const full of tsFiles(TS_DIR)) {
    const rel = path.relative(TS_DIR, full);
    const src = fs.readFileSync(full, 'utf8');
    files.set(full, { rel, src });
    const ast = parse(src, rel);
    const suppressed = new Set();
    src.split('\n').forEach((l, i) => { if (/@ts-(expect-error|ignore)/.test(l)) suppressed.add(i + 2); });
    const take = !onlyFiles || onlyFiles.has(rel);
    const visit = (node, hint, cls) => {
        if (!node || typeof node.type !== 'string') return;
        if (node.type === 'CallExpression' || node.type === 'NewExpression') {
            const c = calleeOf(node);
            if (c) {
                namedCalls.set(c.name, (namedCalls.get(c.name) || 0) + 1);
                if (c.apply || suppressed.has(lineOf(src, node.start))) hiddenNames.add(c.name);
            }
        }
        const isFn = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type);
        if (isFn && node.body && take) {
            const name = node.id?.name || hint || null;
            if (name && (!nameRe || nameRe.test(name))) {
                const params = node.params.filter((p) => !(p.type === 'Identifier' && p.name === 'this'));
                const body = src.slice(node.body.start, node.body.end);
                params.forEach((p, idx) => {
                    const ta = p.type === 'Identifier' && p.typeAnnotation?.typeAnnotation;
                    if (!ta || ta.type !== 'TSTypeReference' || ta.typeName?.name !== 'Any' || ta.typeArguments) return;
                    if (src.slice(ta.start, ta.end) !== 'Any') return;
                    // The `?` of `x?: Any` (run B removes it: `never | undefined` would let `any` through).
                    const q = p.optional ? src.indexOf('?', p.start + p.name.length) : -1;
                    if (p.optional && !/^\s*$/.test(src.slice(p.start + p.name.length, q))) throw new Error(`${rel}: no ? at ${p.name}`);
                    // A parameter the body reassigns also holds what is assigned: not a caller-only type.
                    const N = `(?<![\\w$.])${p.name.replace(/\$/g, '\\$')}(?![\\w$])`;
                    const reassigned = new RegExp(`${N}\\s*(=(?![=>])|[-+*/%|&^]=|\\|\\|=|\\?\\?=|&&=|\\+\\+|--)|(\\+\\+|--)\\s*${N}`).test(body);
                    // ... and from every optional parameter before it (a required one can't follow an optional one).
                    const qs = params.slice(0, idx + 1).filter((o) => o.type === 'Identifier' && o.optional).map((o) => src.indexOf('?', o.start + o.name.length));
                    cands.push({ id: cands.length, file: full, rel, fn: name, name: p.name, idx, start: ta.start, end: ta.end, q, qs, line: lineOf(src, p.start), optional: !!p.optional, reassigned, fnStart: node.start, fnEndLine: lineOf(src, node.end) });
                });
            }
        }
        for (const [k, v] of Object.entries(node)) {
            if (k === 'parent') continue;
            let h = null, c = cls;
            if (node.type === 'MethodDefinition' && k === 'value') h = node.kind === 'constructor' ? cls : keyName(node.key);
            else if ((node.type === 'Property' || node.type === 'PropertyDefinition') && k === 'value') h = keyName(node.key);
            else if (node.type === 'VariableDeclarator' && k === 'init') h = node.id?.type === 'Identifier' ? node.id.name : null;
            else if (node.type === 'AssignmentExpression' && k === 'right') h = node.left.type === 'Identifier' ? node.left.name : node.left.type === 'MemberExpression' && !node.left.computed ? keyName(node.left.property) : null;
            if ((node.type === 'ClassDeclaration' || node.type === 'ClassExpression') && k === 'body') c = node.id?.name || hint;
            if (Array.isArray(v)) v.forEach((x) => visit(x, null, c));
            else if (v && typeof v === 'object') visit(v, h, c);
        }
    };
    visit(ast, null, null);
}
function calleeOf(call) {
    let c = call.callee;
    while (c && (c.type === 'TSNonNullExpression' || c.type === 'ParenthesizedExpression' || c.type === 'TSAsExpression')) c = c.expression;
    if (!c) return null;
    if (c.type === 'Identifier') return { name: c.name, shift: 0 };
    if (c.type === 'MemberExpression') {
        const prop = c.computed ? (typeof c.property.value === 'string' ? c.property.value : null) : keyName(c.property);
        if (!prop) return null;
        if (prop === 'call' || prop === 'apply') {
            const inner = calleeOf({ callee: c.object });
            if (inner) return prop === 'call' ? { name: inner.name, shift: 1 } : { name: inner.name, apply: true };
        }
        return { name: prop, shift: 0 };
    }
    return null;
}

// 2. Layers: the k-th candidate parameter of each function name. tsc reports only the FIRST bad argument of a call,
//    so two probed parameters of one function would hide each other; one per name also keeps run B's mapping unique.
const fnKey = (c) => `${c.file}:${c.fnStart}`;
const byName = new Map();
for (const c of cands) {
    if (!byName.has(c.fn)) byName.set(c.fn, new Map());
    const m = byName.get(c.fn);
    if (!m.has(fnKey(c))) m.set(fnKey(c), []);
    m.get(fnKey(c)).push(c);
}
const layers = [];
for (const fns of byName.values()) [...fns.values()].flat().forEach((c, k) => { (layers[k] ||= []).push(c); });
console.log(`${cands.length} candidate parameters in ${[...byName.values()].reduce((n, m) => n + m.size, 0)} functions, ${layers.length} layers`);

// 3./4. Probe runs.
const originals = new Map([...files].map(([f, v]) => [f, v.src]));
function restore() {
    for (const [f, src] of originals) if (fs.readFileSync(f, 'utf8') !== src) fs.writeFileSync(f, src);
    if (fs.existsSync(PROBE_FILE)) fs.unlinkSync(PROBE_FILE);
}
process.on('SIGINT', () => { restore(); process.exit(130); });
function tsc() {
    try { execFileSync(process.execPath, [TSC, '-p', 'tsconfig.json', '--pretty', 'false', '--noErrorTruncation'], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe', maxBuffer: 1 << 28 }); return ''; }
    catch (e) { return e.stdout || ''; }
}
function errors(out) {
    const res = [];
    for (const line of out.split('\n')) {
        const m = line.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/);
        if (m) res.push({ file: path.resolve(ROOT, m[1]), line: +m[2], col: +m[3], code: m[4], msg: m[5] });
    }
    return res;
}
function probe(layer, kind) {
    const byFile = new Map();
    for (const c of layer) { if (!byFile.has(c.file)) byFile.set(c.file, []); byFile.get(c.file).push(c); }
    const probed = new Map();
    for (const [f, list] of byFile) {
        let src = originals.get(f);
        for (const c of [...list].sort((a, b) => b.start - a.start)) {
            src = src.slice(0, c.start) + (kind === 'A' ? `__P_${c.id}` : 'never') + src.slice(c.end);
            if (kind === 'B') for (const q of [...c.qs].sort((a, b) => b - a)) src = src.slice(0, q) + src.slice(q + 1);
        }
        fs.writeFileSync(f, src); probed.set(f, src);
    }
    if (kind === 'A') fs.writeFileSync(PROBE_FILE, layer.map((c) => `interface __P_${c.id} { __probe_${c.id}: '__P_${c.id}' }`).join('\n') + '\n');
    try { const o = tsc(); if (process.env.CT_DEBUG) console.log(o); return { errs: errors(o), probed }; } finally { restore(); }
}
const obs = new Map(cands.map((c) => [c.id, []])); // id -> [{type, at}]
const argIndex = new Map(); // file -> Map(offset -> {name, idx})
function argsAt(file, src) {
    const m = new Map();
    const ast = parse(src, path.relative(TS_DIR, file));
    const visit = (node) => {
        if (!node || typeof node.type !== 'string') return;
        if (node.type === 'CallExpression' || node.type === 'NewExpression') {
            const c = calleeOf(node);
            // Every reading of the call: `f.call(t, x)` / `f.bind(t, x)` (x is f's argument 0), and a method that is
            // itself named call/apply/bind (x is its argument 1).
            const readings = [];
            if (c && !c.apply) readings.push(c);
            const cal = node.callee?.type === 'MemberExpression' && !node.callee.computed ? keyName(node.callee.property) : null;
            if (cal === 'bind') { const inner = calleeOf({ callee: node.callee.object }); if (inner) readings.push({ name: inner.name, shift: 1 }); }
            if (cal === 'call' || cal === 'apply' || cal === 'bind') readings.push({ name: cal, shift: 0 });
            node.arguments.forEach((a, i) => { for (const r of readings) if (i - r.shift >= 0) { if (!m.has(a.start)) m.set(a.start, []); m.get(a.start).push({ name: r.name, idx: i - r.shift }); } });
        }
        for (const [k, v] of Object.entries(node)) { if (k === 'parent') continue; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v === 'object') visit(v); }
    };
    visit(ast);
    return m;
}
const offsetOf = (src, line, col) => { let off = 0; for (let n = 1; n < line; n++) off = src.indexOf('\n', off) + 1; return off + col - 1; };
const unparsed = [];
layers.forEach((layer, k) => {
    const A = probe(layer, 'A');
    for (const e of A.errs) {
        // Only errors AT a call argument: the same messages also come from assignments and returns in the bodies.
        const asrc = A.probed.get(e.file) ?? originals.get(e.file);
        if (!asrc) continue;
        if (!argIndex.has('A' + e.file + k)) argIndex.set('A' + e.file + k, argsAt(e.file, asrc));
        if (!argIndex.get('A' + e.file + k).has(offsetOf(asrc, e.line, e.col))) continue;
        let m = e.msg.match(/^Argument of type '(.*)' is not assignable to parameter of type '__P_(\d+)(?: \| undefined)?'\.$/)
            || e.msg.match(/^Property '__probe_\d+' is missing in type '(.*)' but required in type '__P_(\d+)'\.$/)
            || e.msg.match(/^Type '(.*)' has no properties in common with type '__P_(\d+)'\.$/);
        if (m) { obs.get(+m[2])?.push({ type: m[1], at: `${path.relative(TS_DIR, e.file)}:${e.line}` }); continue; }
        const p = e.msg.match(/parameter of type '__P_(\d+)'|in type '__P_(\d+)'|with type '__P_(\d+)'/);
        if (p && (e.code === 'TS2345' || e.code === 'TS2741' || e.code === 'TS2559' || e.code === 'TS2353')) { const id = +(p[1] || p[2] || p[3]); obs.get(id)?.push({ type: '?', at: `${path.relative(TS_DIR, e.file)}:${e.line}` }); unparsed.push(e.msg); }
    }
    const B = probe(layer, 'B');
    const inLayer = new Map(layer.map((c) => [`${c.fn}#${c.idx}`, c]));
    for (const e of B.errs) {
        const m = e.msg.match(/^Argument of type '(any|unknown)' is not assignable to parameter of type 'never'\.$/);
        if (!m) continue;
        const src = B.probed.get(e.file) ?? originals.get(e.file);
        if (!src) continue;
        if (!argIndex.has(e.file + k)) argIndex.set(e.file + k, argsAt(e.file, src));
        const at = argIndex.get(e.file + k).get(offsetOf(src, e.line, e.col));
        const c = at && at.map((r) => inLayer.get(`${r.name}#${r.idx}`)).find(Boolean);
        if (c) obs.get(c.id).push({ type: m[1], at: `${path.relative(TS_DIR, e.file)}:${e.line}` });
        if (c) anyArgs.push(`${path.relative(TS_DIR, e.file)}:${e.line}:${e.col}\t${c.fn}#${c.idx}\t${argText(src, offsetOf(src, e.line, e.col))}`);
        else unparsed.push(`unmapped any at ${path.relative(TS_DIR, e.file)}:${e.line}:${e.col}`);
    }
    process.stdout.write(`layer ${k + 1}/${layers.length}: ${layer.length} params, A ${A.errs.length} errors, B ${B.errs.length}\n`);
});
restore();
for (const [f, src] of originals) if (fs.readFileSync(f, 'utf8') !== src) throw new Error(`${f} not restored`);

// 5. Suggestions.
function splitUnion(t) {
    const parts = []; let depth = 0, cur = '';
    for (let i = 0; i < t.length; i++) {
        const ch = t[i];
        if ('<({['.includes(ch)) depth++; else if ('>)}]'.includes(ch)) depth--;
        if (depth === 0 && t.startsWith(' | ', i)) { parts.push(cur); cur = ''; i += 2; continue; }
        cur += ch;
    }
    parts.push(cur);
    return parts.map((s) => s.trim());
}
function widen(p) {
    if (/^(".*"|'.*'|`.*`)$/.test(p)) return 'string';
    if (/^-?\d/.test(p)) return 'number';
    if (p === 'true' || p === 'false') return 'boolean';
    return p;
}
const imports = (name) => { const base = name.replace(/\[\]$/, ''); return exported.has(base) ? [{ type: base, from: exported.get(base) }] : []; };
const JQ = /^JQuery(\.\w+)?(<.*>)?$/; // @types/jquery's global types (types session 29): a set, an event
const known = (p) => { const base = p.replace(/(\[\])+$/, ''); return ['string', 'number', 'boolean', 'null'].includes(base) || exported.has(base) || DOM.test(base) || JQ.test(base); };
const out = []; const report = []; const tally = {};
for (const c of cands) {
    const list = obs.get(c.id);
    const counts = new Map();
    for (const o of list) counts.set(o.type, (counts.get(o.type) || 0) + 1);
    const seen = [...counts].map(([t, n]) => `${t}${n > 1 ? ' x' + n : ''}`).join(', ');
    const named = namedCalls.get(c.fn) || 0;
    let why = null, type = null;
    if (hiddenNames.has(c.fn)) why = 'hidden';
    else if (c.reassigned) why = 'reassigned';
    else if (!list.length) why = 'no-typed-callers';
    else if (list.some((o) => o.type === 'any' || o.type === 'unknown' || /^__P_\d+$/.test(o.type))) why = 'any-caller';
    else if (list.some((o) => o.type === '?')) why = 'unparsed';
    else {
        let parts = new Set(list.flatMap((o) => splitUnion(o.type)).map(widen));
        if (parts.has('undefined')) { if (c.optional) parts.delete('undefined'); else why = 'passes-undefined'; }
        if (!why) {
            const bad = [...parts].filter((p) => !known(p));
            if (bad.length) why = 'unnamed:' + bad.join('|');
        }
        if (!why) {
            parts = [...parts].filter((p) => ![...parts].some((q) => q !== p && ancestors(p.replace(/\[\]$/, '')).has(q.replace(/\[\]$/, '')) && p.endsWith('[]') === q.endsWith('[]')));
            const order = (p) => (p === 'null' ? 2 : exported.has(p.replace(/(\[\])+$/, '')) ? 0 : 1);
            type = parts.sort((a, b) => order(a) - order(b) || a.localeCompare(b)).join(' | ');
            if (parts.length > 1 && parts.some((p) => p.endsWith('[]'))) type = parts.map((p) => (p.endsWith('[]') ? `(${p.slice(0, -2)})[]`.replace(/^\((\w+)\)/, '$1') : p)).join(' | ');
        }
    }
    tally[why ? why.replace(/:.*/, '') : 'SUGGEST'] = (tally[why ? why.replace(/:.*/, '') : 'SUGGEST'] || 0) + 1;
    report.push([type ? 'SUGGEST' : why, `${c.rel}:${c.line}`, `${c.fn}(${c.optional ? c.name + '?' : c.name})`, type || '-', `calls=${list.length}/${named}`, seen].join('\t'));
    if (type) {
        const imps = [...new Set(splitUnion(type).flatMap(imports).map((i) => JSON.stringify(i)))].map((s) => JSON.parse(s));
        out.push({ file: c.rel, start: c.start, end: c.end, line: c.line, fnEndLine: c.fnEndLine, name: c.name, fn: c.fn, type, imports: imps, optional: false, keptOptional: c.optional, calls: list.length, named });
    }
}
fs.writeFileSync(args[0], JSON.stringify(out, null, 1));
if (opt('--any-args')) fs.writeFileSync(opt('--any-args'), anyArgs.sort().join('\n') + '\n');
if (opt('--report')) fs.writeFileSync(opt('--report'), report.sort().join('\n') + '\n');
console.log(JSON.stringify(tally));
if (unparsed.length) console.log(`${unparsed.length} unparsed/unmapped probe errors, all: ${unparsed.join(' | ')}`);
console.log(`${out.length} suggestions -> ${args[0]}`);
