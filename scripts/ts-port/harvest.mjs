#!/usr/bin/env node
// Usage harvest for the types track (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): which properties the ported client
// reads, writes and calls on variables with given names, grouped by page (game / lobby / both), with how those
// variables are declared. Syntax only (rolldown's oxc parser; TypeScript 7 has no JS compiler API).
//
//   node scripts/ts-port/harvest.mjs '<name regex>' [--min N] [--where prop] [--files] [--decls]
//
//   '<name regex>'  anchored, e.g. 'ship|lship' or 'hex|pos|position|offset'
//   --min N         list only properties used at least N times (default 1)
//   --where prop    print every location of that property instead of the summary
//   --files         add the per-file counts to each property row
//   --decls         list each declaration with its annotation (default: counts only)
//   --suggest       for each declaration annotated `Any`, the properties used on THAT variable (scope-resolved
//                   to the innermost function declaring the name) and a suggested type from RULES below
//   --json FILE     with --suggest: write [{file, start, end, name, props, type}] for apply-types.mjs
//   --json-all      with --json: also write the declarations with no suggestion (for match-types.mjs)
//   --pages LIST    only files of these pages (game,lobby,both,support; support = not in ported.json)
//   --props-json F  write {prop: {reads, writes, calls, owners, pages}} (for draft-interface.mjs)
//   --rules FILE    extra --suggest rules, tried first: [{type, from, all: [...], any: [...]}] (see RULES)
//   --pass-on SPEC  with --suggest: a type for variables used with no property (only passed on), by name:
//                   'name=Type@from,...' (e.g. 'weapon=Weapon@model/shipSystem'); the compiler checks the callees
//
// A use is `name.prop` or `name?.prop` where `name` is an identifier matching the regex; `this.name.prop` is
// counted under `this.name`. Computed access (`name[x]`) is counted as `[]`. A write is an assignment or ++/--
// target; a call is `name.prop(...)`.
import fs from 'node:fs';
import path from 'node:path';
import { parseAst } from 'rolldown/parseAst';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const TS_DIR = path.join(ROOT, 'source/public/client-ts');

const args = process.argv.slice(2);
if (!args[0] || args[0].startsWith('--')) {
    console.error("usage: harvest.mjs '<name regex>' [--min N] [--where prop] [--files] [--decls]");
    process.exit(2);
}
const nameRe = new RegExp('^(?:' + args[0] + ')$');
const opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
const min = Number(opt('--min') ?? 1);
const where = opt('--where');
const showFiles = args.includes('--files');
const showDecls = args.includes('--decls');
const suggest = args.includes('--suggest');
const pageFilter = opt('--pages') ? new Set(opt('--pages').split(',')) : null; // game,lobby,both,support
const propsJson = opt('--props-json');
const rulesFile = opt('--rules');
const jsonOut = opt('--json');

// Page of each TS file, from ported.json (legacy client/X.js -> client-ts/X.ts).
const ported = JSON.parse(fs.readFileSync(path.join(TS_DIR, 'ported.json'), 'utf8'));
const pagesOf = new Map();
for (const page of ['game', 'lobby']) {
    for (const legacy of Object.keys(ported[page] ?? {})) {
        const rel = legacy.replace(/^client\//, '').replace(/\.js$/, '.ts');
        if (!pagesOf.has(rel)) pagesOf.set(rel, new Set());
        pagesOf.get(rel).add(page);
    }
}
const pageTag = (rel) => {
    const p = pagesOf.get(rel);
    if (!p) return 'support';
    return p.size === 2 ? 'both' : [...p][0];
};

function* tsFiles(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'dist') yield* tsFiles(full); }
        else if (e.name.endsWith('.ts') && !e.name.endsWith('.d.ts')) yield full;
    }
}

const lineStarts = (src) => { const s = [0]; for (let i = 0; i < src.length; i++) if (src[i] === '\n') s.push(i + 1); return s; };
const lineOf = (starts, pos) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; };

// The owner name of a member expression's object: `ship` or `this.ship`.
function ownerName(obj) {
    if (obj.type === 'Identifier') return obj.name;
    if (obj.type === 'MemberExpression' && !obj.computed && obj.object.type === 'ThisExpression' && obj.property.type === 'Identifier') return 'this.' + obj.property.name;
    return null;
}
const matches = (owner) => owner !== null && nameRe.test(owner.replace(/^this\./, ''));

const annText = (src, node) => {
    const t = node.typeAnnotation?.typeAnnotation;
    return t ? src.slice(t.start, t.end).replace(/\s+/g, ' ') : '(none)';
};

const props = new Map(); // prop -> {reads, writes, calls, pages:Set, files:Map, owners:Set, locs:[]}
const decls = new Map(); // annotation -> [{file,line,name,kind}]
let fileCount = 0;

for (const full of tsFiles(TS_DIR)) {
    const rel = path.relative(TS_DIR, full);
    const src = fs.readFileSync(full, 'utf8');
    let ast;
    try { ast = parseAst(src, { lang: 'ts' }, rel); } catch (e) { console.error('parse failed: ' + rel + ': ' + e.message.split('\n')[0]); continue; }
    fileCount++;
    const starts = lineStarts(src);
    const page = pageTag(rel);
    if (pageFilter && !pageFilter.has(page)) continue;

    const scopes = [{ names: new Map() }]; // innermost last; names: name -> decl record (for --suggest)
    const addDecl = (idNode, kind, scope = scopes[scopes.length - 1], afterOptional = false) => {
        if (idNode?.type !== 'Identifier' || !nameRe.test(idNode.name)) return;
        const a = annText(src, idNode);
        const t = idNode.typeAnnotation?.typeAnnotation;
        const d = { file: rel, line: lineOf(starts, idNode.start), name: idNode.name, kind, ann: a, annStart: t?.start, annEnd: t?.end, props: new Set(), optional: !!idNode.optional, afterOptional };
        if (!decls.has(a)) decls.set(a, []);
        decls.get(a).push(d);
        scope.names.set(idNode.name, d);
    };
    const resolve = (name) => { for (let i = scopes.length - 1; i >= 0; i--) { const d = scopes[i].names.get(name); if (d) return d; } return null; };

    const visit = (node, parent, key) => {
        if (!node || typeof node.type !== 'string') return;
        switch (node.type) {
            case 'VariableDeclarator': addDecl(node.id, 'var'); break;
            case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': case 'TSDeclareFunction': {
                const scope = { names: new Map() };
                scopes.push(scope);
                let seenOptional = false;
                for (const p of node.params ?? []) {
                    const id = p.type === 'AssignmentPattern' ? p.left : p;
                    addDecl(id, 'param', scope, seenOptional);
                    if (id.optional || p.type === 'AssignmentPattern' || p.type === 'RestElement') seenOptional = true;
                }
                for (const k of ['body']) if (node[k]) visit(node[k], node, k);
                scopes.pop();
                return;
            }
            case 'PropertyDefinition': if (node.key?.type === 'Identifier') addDecl({ ...node.key, typeAnnotation: node.typeAnnotation }, 'field'); break;
            case 'MemberExpression': {
                const owner = ownerName(node.object);
                if (matches(owner)) {
                    const prop = node.computed ? '[]' : node.property.name;
                    const isWrite = (parent?.type === 'AssignmentExpression' && key === 'left') || parent?.type === 'UpdateExpression';
                    const isCall = parent?.type === 'CallExpression' && key === 'callee';
                    if (!props.has(prop)) props.set(prop, { reads: 0, writes: 0, calls: 0, pages: new Set(), files: new Map(), owners: new Set(), locs: [] });
                    const r = props.get(prop);
                    if (isWrite) r.writes++; else if (isCall) r.calls++; else r.reads++;
                    r.pages.add(page);
                    r.files.set(rel, (r.files.get(rel) ?? 0) + 1);
                    r.owners.add(owner);
                    if (!owner.startsWith('this.')) { const d = resolve(owner); if (d) d.props.add(prop); }
                    if (where === prop) {
                        const ln = lineOf(starts, node.start);
                        r.locs.push(`${rel}:${ln}  ${src.slice(starts[ln - 1], (starts[ln] ?? src.length + 1) - 1).trim().slice(0, 140)}`);
                    }
                }
                break;
            }
        }
        for (const k of Object.keys(node)) {
            if (k === 'start' || k === 'end' || k === 'type') continue;
            const v = node[k];
            if (Array.isArray(v)) for (const c of v) visit(c, node, k);
            else if (v && typeof v === 'object') visit(v, node, k);
        }
    };
    visit(ast, null, null);
}

if (where) {
    const r = props.get(where);
    if (!r) { console.log(`no uses of .${where}`); process.exit(0); }
    for (const l of r.locs) console.log(l);
    process.exit(0);
}

// Suggested type from the properties a variable is used with: the first rule whose `all` set contains every
// used property (and that matches at least one) wins. Extend per type session.
const RULES = [
    { type: 'Offset', from: 'model/hexagon/Offset', any: ['toCube', 'getNeighbours', 'getNeighbourAtDirection', 'add', 'equals', 'distanceTo'], all: ['q', 'r', 'toCube', 'getNeighbours', 'getNeighbourAtDirection', 'add', 'equals', 'distanceTo', 'neighbours'] },
    { type: 'HexCoord', from: 'types/geometry', any: ['q', 'r'], all: ['q', 'r'] },
    { type: 'Cube', from: 'model/hexagon/Cube', any: ['toOffset', 'getNeighbours', 'add', 'subtract', 'scale', 'round', 'distanceTo', 'moveToDirection', 'equals'], all: ['x', 'y', 'z', 'toOffset', 'getNeighbours', 'add', 'subtract', 'scale', 'round', 'distanceTo', 'moveToDirection', 'equals', 'getFacing', 'clone'] },
    { type: 'Point', from: 'types/geometry', any: ['x', 'y'], all: ['x', 'y'] },
];
const passOn = {};
for (const e of (opt('--pass-on') ?? '').split(',').filter(Boolean)) {
    const [name, rest] = e.split('='); const [type, from] = rest.split('@');
    passOn[name] = { type, from };
}
if (rulesFile) RULES.unshift(...JSON.parse(fs.readFileSync(rulesFile, 'utf8')));
if (propsJson) {
    const o = {};
    for (const [p, r] of props) o[p] = { reads: r.reads, writes: r.writes, calls: r.calls, owners: [...r.owners].sort(), pages: [...r.pages].sort() };
    fs.writeFileSync(propsJson, JSON.stringify(o, null, 1));
}
if (suggest) {
    const out = [];
    for (const d of decls.get('Any') ?? []) {
        const used = [...d.props];
        // An optional parameter (`x?: Any`, a converter artefact: legacy callers always pass it) loses its `?` when
        // typed; that is only legal when no earlier parameter is optional, so those are left for later.
        const rule = d.afterOptional ? undefined : used.length ? RULES.find((r) => used.every((p) => r.all.includes(p)) && used.some((p) => r.any.includes(p))) : passOn[d.name];
        out.push({ file: d.file, line: d.line, start: d.annStart, end: d.annEnd, name: d.name, kind: d.kind, optional: d.optional, afterOptional: d.afterOptional, props: used.sort(), type: rule?.type ?? null, from: rule?.from ?? null });
    }
    out.sort((a, b) => (a.type ?? '~').localeCompare(b.type ?? '~') || a.file.localeCompare(b.file) || a.line - b.line);
    const byType = {};
    for (const o of out) byType[o.type ?? '(no suggestion)'] = (byType[o.type ?? '(no suggestion)'] ?? 0) + 1;
    console.log(`${out.length} declarations annotated Any: ` + Object.entries(byType).map(([t, n]) => `${t} ${n}`).join(', '));
    for (const o of out) console.log(`  ${(o.type ?? '-').padEnd(9)} ${o.file}:${o.line} ${o.kind} ${o.name}${o.optional ? '?' : ''} {${o.props.join(', ')}}${o.afterOptional ? '  (after an optional parameter)' : ''}`);
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(args.includes('--json-all') ? out : out.filter((o) => o.type), null, 1));
    process.exit(0);
}

const total = (r) => r.reads + r.writes + r.calls;
const rows = [...props.entries()].filter(([, r]) => total(r) >= min).sort((a, b) => total(b[1]) - total(a[1]) || a[0].localeCompare(b[0]));
console.log(`/${args[0]}/ over ${fileCount} files: ${props.size} properties, ${[...props.values()].reduce((s, r) => s + total(r), 0)} uses` + (min > 1 ? ` (showing ${rows.length} with >= ${min})` : ''));
console.log('prop'.padEnd(28) + 'read write call  pages        owners');
for (const [prop, r] of rows) {
    let line = prop.padEnd(28) + String(r.reads).padStart(4) + String(r.writes).padStart(6) + String(r.calls).padStart(5) + '  ' + [...r.pages].sort().join(',').padEnd(12) + ' ' + [...r.owners].sort().join(',');
    if (showFiles) line += '\n      ' + [...r.files.entries()].sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f}:${n}`).join(' ');
    console.log(line);
}
console.log('\ndeclarations by annotation:');
for (const [a, list] of [...decls.entries()].sort((x, y) => y[1].length - x[1].length)) {
    console.log(`  ${String(list.length).padStart(5)}  ${a}`);
    if (showDecls) for (const d of list) console.log(`           ${d.file}:${d.line} ${d.kind} ${d.name}`);
}
