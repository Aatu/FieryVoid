#!/usr/bin/env node
// Real-data survey for the types track (TYPESCRIPT_CLIENT_PLAN.md, Phase 2, step 2): the value types seen at each
// field path of the client game data, from dump-gamedata.php's output. Two modes:
//
//   ... dump-gamedata.php | node scripts/ts-port/survey.mjs --out survey.json      collect (stdin, one doc per line)
//   node scripts/ts-port/survey.mjs survey.json [--root PATH] [--depth N] [--grep RE]   report
//
// Paths: `ships[]` is any element of an array, `systems{#}` any value of an object whose keys are all numeric (the
// server's id-keyed maps). A row: path, how often it is present when its parent object is (a field under 100% is
// optional), the value kinds seen with counts, and up to 8 distinct values for strings/numbers/booleans that take
// few values (enums, sentinels such as "N/A"). Kinds: null, bool, int, float, str, numstr (a numeric string),
// array, map (numeric-keyed object), obj.
import fs from 'node:fs';
import readline from 'node:readline';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
const MAX_DISTINCT = 8;

function kindOf(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    switch (typeof v) {
        case 'boolean': return 'bool';
        case 'number': return Number.isInteger(v) ? 'int' : 'float';
        case 'string': return v !== '' && !isNaN(Number(v)) ? 'numstr' : 'str';
        case 'object': { const ks = Object.keys(v); return ks.length && ks.every((k) => /^-?\d+$/.test(k)) ? 'map' : 'obj'; }
        default: return typeof v;
    }
}

async function collect(outFile) {
    const stats = {}; // path -> {n, parentN, kinds:{}, values:{} | null}
    const parents = {}; // obj path -> times seen (for presence)
    let docs = 0, errors = 0;
    const errorSamples = [];
    const walk = (v, p) => {
        const k = kindOf(v);
        const s = (stats[p] ??= { n: 0, kinds: {}, values: {} });
        s.n++;
        s.kinds[k] = (s.kinds[k] ?? 0) + 1;
        if (s.values && (k === 'str' || k === 'numstr' || k === 'int' || k === 'float' || k === 'bool' || k === 'null')) {
            const key = JSON.stringify(v).slice(0, 60);
            s.values[key] = (s.values[key] ?? 0) + 1;
            if (Object.keys(s.values).length > MAX_DISTINCT) s.values = null;
        }
        if (k === 'array') for (const e of v) walk(e, p + '[]');
        else if (k === 'map') for (const key in v) walk(v[key], p + '{#}');
        else if (k === 'obj') {
            parents[p] = (parents[p] ?? 0) + 1;
            for (const key in v) walk(v[key], p + (p ? '.' : '') + key);
        }
    };
    const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    for await (const line of rl) {
        if (!line.trim()) continue;
        let doc;
        try { doc = JSON.parse(line); } catch (e) { errors++; if (errorSamples.length < 5) errorSamples.push('unparsable line: ' + line.slice(0, 120)); continue; }
        if (doc.error || !doc.data || typeof doc.data !== 'object' || !(doc.data.ships || doc.data.blueprints)) { errors++; if (errorSamples.length < 5) errorSamples.push(`${doc.gameid}/${doc.viewer}: ${doc.error ?? JSON.stringify(doc.data).slice(0, 80)}`); continue; }
        docs++;
        walk(doc.data, '');
    }
    // presence: n / times the parent object was seen
    for (const [p, s] of Object.entries(stats)) {
        const m = p.match(/^(.*?)(?:\.([^.[{]+))$/) ?? (p.includes('.') ? null : ['', '', p]);
        const parent = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '';
        if (!/[\]}]$/.test(p) && parents[parent] !== undefined) s.parentN = parents[parent];
        void m;
    }
    fs.writeFileSync(outFile, JSON.stringify({ docs, errors, errorSamples, stats }));
    console.log(`${docs} documents surveyed, ${errors} skipped, ${Object.keys(stats).length} paths -> ${outFile}`);
    for (const e of errorSamples) console.log('  skipped: ' + e);
}

function report(file) {
    const { docs, stats } = JSON.parse(fs.readFileSync(file, 'utf8'));
    const root = opt('--root') ?? '';
    const depth = Number(opt('--depth') ?? 1);
    const grep = opt('--grep') ? new RegExp(opt('--grep')) : null;
    const rel = (p) => (root === '' ? p : p.startsWith(root) ? p.slice(root.length).replace(/^\./, '') : null);
    const levels = (r) => (r.match(/\.|\[\]|\{#\}/g) ?? []).length + (r === '' ? 0 : 1);
    const rows = [];
    for (const [p, s] of Object.entries(stats)) {
        const r = rel(p);
        if (r === null || r === '' || levels(r) > depth) continue;
        if (grep && !grep.test(p)) continue;
        rows.push([r, s]);
    }
    rows.sort((a, b) => a[0].localeCompare(b[0]));
    console.log(`${docs} documents; ${rows.length} paths under "${root || '(top)'}" to depth ${depth}`);
    for (const [r, s] of rows) {
        const presence = s.parentN ? Math.round((100 * s.n) / s.parentN) + '%' : '';
        const kinds = Object.entries(s.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${n}`).join(' ');
        const vals = s.values ? '  = ' + Object.entries(s.values).sort((a, b) => b[1] - a[1]).map(([v, n]) => `${v}(${n})`).join(' ') : '';
        console.log(`${r.padEnd(40)} ${presence.padStart(5)}  ${kinds}${vals}`);
    }
}

if (opt('--out')) await collect(opt('--out'));
else if (args[0] && !args[0].startsWith('--')) report(args[0]);
else { console.error('usage: survey.mjs --out FILE  (stdin)  |  survey.mjs FILE [--root PATH] [--depth N] [--grep RE]'); process.exit(2); }
