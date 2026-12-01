#!/usr/bin/env node
// Drafts a TypeScript interface for the types track (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): the properties the client
// uses (harvest.mjs --props-json) typed from the real data (survey.mjs --out), one row per property, for review.
//
//   node scripts/ts-port/draft-interface.mjs NAME props.json survey.json 'root[]' ['root2[]' ...] [--methods FILE.ts]
//
// Types from the survey's kinds: int/float -> number, str -> string, numstr -> string (marked), bool -> boolean,
// null -> null, array -> Any[], map -> Record<number, Any>, obj -> Any. Presence: a field is required when some
// root always carries it (the client merges the roots, e.g. the server JSON and the static blueprint), else `?`.
// Properties the data never has: methods (`X.prototype.name =` or `name(` in --methods files), fields the client
// writes (`// client-set`), and the rest (`// usage only`: review - often a misnamed variable or a dead read).
import fs from 'node:fs';

const [name, propsFile, surveyFile, ...rest] = process.argv.slice(2);
if (!name || !propsFile || !surveyFile) { console.error("usage: draft-interface.mjs NAME props.json survey.json 'root[]' ... [--methods FILE.ts ...]"); process.exit(2); }
const roots = [], methodFiles = [];
for (let i = 0; i < rest.length; i++) { if (rest[i] === '--methods') methodFiles.push(rest[++i]); else roots.push(rest[i]); }

const props = JSON.parse(fs.readFileSync(propsFile, 'utf8'));
const { stats } = JSON.parse(fs.readFileSync(surveyFile, 'utf8'));
const methods = new Set();
for (const f of methodFiles) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\.prototype\.([A-Za-z_$][\w$]*)\s*=/g)) methods.add(m[1]);
    for (const m of src.matchAll(/^\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*(?::[^{]+)?\{/gm)) methods.add(m[1]);
}

const KIND_TS = { int: 'number', float: 'number', str: 'string', numstr: 'string', bool: 'boolean', null: 'null', array: 'Any[]', map: 'Record<number, Any>', obj: 'Any' };
const out = [];
const counts = { data: 0, method: 0, client: 0, usage: 0 };
for (const [prop, use] of Object.entries(props).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (prop === '[]') continue;
    const uses = `${use.reads}r ${use.writes}w ${use.calls}c`;
    const seen = roots.map((r) => ({ root: r, s: stats[r + '.' + prop] })).filter((x) => x.s);
    if (seen.length) {
        const kinds = {};
        for (const { s } of seen) for (const [k, n] of Object.entries(s.kinds)) kinds[k] = (kinds[k] ?? 0) + n;
        const tsTypes = [...new Set(Object.keys(kinds).map((k) => KIND_TS[k]))];
        if (tsTypes.includes('Any')) tsTypes.splice(0, tsTypes.length, 'Any');
        const always = seen.some(({ s }) => s.parentN && s.n >= s.parentN);
        const where = seen.map(({ root, s }) => `${root.replace(/\[\]$/, '')} ${s.parentN ? Math.round((100 * s.n) / s.parentN) : '?'}%`).join(', ');
        const odd = kinds.numstr ? ' NUMSTR' : '';
        out.push(`    ${prop}${always ? '' : '?'}: ${tsTypes.join(' | ')}; // ${where}; ${Object.entries(kinds).map(([k, n]) => k + ':' + n).join(' ')}; ${uses}${odd}`);
        counts.data++;
    } else if (methods.has(prop) || (use.calls > 0 && use.reads === 0 && use.writes === 0)) {
        out.push(`    ${prop}(...args: Any[]): Any; // method; ${uses}`);
        counts.method++;
    } else if (use.writes > 0) {
        out.push(`    ${prop}?: Any; // client-set; ${uses}`);
        counts.client++;
    } else {
        out.push(`    ${prop}?: Any; // usage only; ${uses}; owners ${use.owners.join(',')}`);
        counts.usage++;
    }
}
console.log(`// draft ${name}: ${counts.data} from data, ${counts.method} methods, ${counts.client} client-set, ${counts.usage} usage only`);
console.log(`export interface ${name} {`);
for (const l of out) console.log(l);
console.log('}');
