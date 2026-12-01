#!/usr/bin/env node
// Applies harvest.mjs --suggest --json output: replaces each listed `Any` annotation with its suggested type and
// adds the `import type` it needs (types track, TYPESCRIPT_CLIENT_PLAN.md Phase 2; `import type` only until the
// switch-over). Afterwards run `yarn typecheck` and fix what the compiler reports.
//
//   node scripts/ts-port/apply-types.mjs suggestions.json [--only Type,Type] [--dry] [--keep-optional]
//
// Each entry: {file (relative to client-ts), start, end, name, type, from (module path relative to client-ts,
// no extension)}, or `imports: [{type, from}, ...]` in place of `from` for a union (caller-types.mjs; types with no
// module, such as `string` or DOM types, need none). Entries whose annotation text is no longer `Any` are skipped
// and reported. `optional: true` drops the parameter's `?`; --keep-optional keeps every `?` (types session 25:
// `x?: Any` -> `x?: T` for the parameters whose bodies guard them).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const TS_DIR = path.join(ROOT, 'source/public/client-ts');
const args = process.argv.slice(2);
if (!args[0]) { console.error('usage: apply-types.mjs suggestions.json [--only Type,Type] [--dry]'); process.exit(2); }
const only = (() => { const i = args.indexOf('--only'); return i < 0 ? null : new Set(args[i + 1].split(',')); })();
const dry = args.includes('--dry');
const keepOptional = args.includes('--keep-optional');

const entries = JSON.parse(fs.readFileSync(args[0], 'utf8')).filter((e) => e.type && (!only || only.has(e.type)));
for (const e of entries) e.imports ||= e.from ? [{ type: e.type, from: e.from }] : [];
const byFile = new Map();
for (const e of entries) { if (!byFile.has(e.file)) byFile.set(e.file, []); byFile.get(e.file).push(e); }

let applied = 0, skipped = 0;
for (const [file, list] of byFile) {
    const full = path.join(TS_DIR, file);
    let src = fs.readFileSync(full, 'utf8');
    const needed = new Map(); // type -> from
    for (const e of list.sort((a, b) => b.start - a.start)) {
        if (src.slice(e.start, e.end) !== 'Any') { console.log(`skip ${file}:${e.line} ${e.name}: annotation is now "${src.slice(e.start, e.end)}"`); skipped++; continue; }
        // `x?: Any` -> `x: T`: the `?` sits right before the annotation's colon.
        let head = src.slice(0, e.start);
        if (e.optional && !keepOptional) head = head.replace(/\?(\s*:\s*)$/, '$1');
        src = head + e.type + src.slice(e.end);
        for (const i of e.imports) needed.set(i.type, i.from);
        applied++;
    }
    for (const [type, from] of needed) {
        let spec = path.relative(path.dirname(file), from).split(path.sep).join('/');
        if (!spec.startsWith('.')) spec = './' + spec;
        if (path.normalize(path.join(path.dirname(file), spec)) === path.normalize(file.replace(/\.ts$/, ''))) continue; // the file defines it
        const already = new RegExp(`import\\s+(?:type\\s+)?\\{[^}]*\\b${type}\\b[^}]*\\}\\s+from\\s+['"]${spec.replace(/[.]/g, '\\.')}['"]`);
        if (already.test(src)) continue;
        const typeImport = new RegExp(`import\\s+type\\s+\\{([^}]*)\\}\\s+from\\s+(['"])${spec.replace(/[.]/g, '\\.')}\\2;`);
        const m = src.match(typeImport);
        if (m) {
            const names = m[1].split(',').map((s) => s.trim()).filter(Boolean);
            names.push(type); names.sort();
            src = src.replace(typeImport, `import type { ${names.join(', ')} } from ${m[2]}${spec}${m[2]};`);
        } else {
            const line = `import type { ${type} } from '${spec}';\n`;
            const imports = [...src.matchAll(/^import [^\n]*;\n/gm)];
            if (imports.length) { const last = imports[imports.length - 1]; const at = last.index + last[0].length; src = src.slice(0, at) + line + src.slice(at); }
            else {
                // after the leading comments (// lines and whole /* */ blocks) and blank lines
                const header = src.match(/^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/)[0];
                const at = header.lastIndexOf('\n') + 1;
                src = src.slice(0, at) + line + src.slice(at);
            }
        }
    }
    if (!dry) fs.writeFileSync(full, src);
}
console.log(`${applied} annotations applied${dry ? ' (dry run)' : ''}, ${skipped} skipped, in ${byFile.size} files`);
