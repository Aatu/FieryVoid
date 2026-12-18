// Wire contract test: validates the server JSON corpus (tests/wire/corpus/, made by corpus.php) against the JSON
// Schema generated from the client's TS types (tools/wire/schema.mjs). Failures are grouped by path pattern (ids and
// indexes normalised); a group not in tests/wire/baseline.json fails the run. See tests/wire/README.md.
//
//   node tests/wire/check.mjs             check (exit 1 on a new group)
//   node tests/wire/check.mjs --update    rewrite baseline.json from this run
//   node tests/wire/check.mjs --report    also write tools/wire/report.json (every group, counts, examples)
import Ajv from 'ajv';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const corpus = path.join(here, 'corpus');
const baselineFile = path.join(here, 'baseline.json');
const update = process.argv.includes('--update');
const report = process.argv.includes('--report');

if (!existsSync(corpus)) {
    console.error('No corpus: run  docker exec -w <repo> fieryvoid-php-1 php tests/wire/corpus.php  first');
    process.exit(2);
}
const schema = JSON.parse(readFileSync(path.join(root, 'tools/wire/wire.schema.json'), 'utf8'));

// PhpMap<T> (types/ship.ts) is a PHP array: json_encode sends a list when its keys are 0..n ([] when empty) and an
// object otherwise; the type comment says so and the readers index it either way. PhpObject<T> (a PHP array with
// named keys) is an object, or [] when empty.
for (const [name, def] of Object.entries(schema.definitions)) {
    if (name.startsWith('PhpMap<')) schema.definitions[name] = { anyOf: [def, { type: 'array', items: def.additionalProperties ?? {} }] };
    if (name.startsWith('PhpObject<')) schema.definitions[name] = { anyOf: [def, { type: 'array', maxItems: 0 }] };
}
schema.$id = 'wire';
const ajv = new Ajv({ allErrors: true, strict: false });
ajv.addSchema(schema);
const validators = Object.fromEntries(['WireGameData', 'WireShip', 'WireBlueprint', 'WireSystem', 'WireCraft'].map((t) => [t, ajv.getSchema(`wire#/definitions/${t}`)]));

const groups = new Map(); // key -> {count, sources:Set, example, where}
const stats = { games: 0, gameReplies: 0, classes: 0, blueprints: 0, ships: 0, systems: 0, crafts: 0 };

function kind(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return v.length ? 'array' : 'empty array';
    if (typeof v === 'string' && v !== '' && !isNaN(Number(v))) return 'numeric string';
    if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
    if (typeof v === 'object' && Object.keys(v).length === 0) return 'empty object';
    return typeof v;
}
function at(obj, pointer) {
    let v = obj;
    for (const seg of pointer.split('/').slice(1)) v = v?.[seg.replace(/~1/g, '/').replace(/~0/g, '~')];
    return v;
}
// ids, indexes and "q,r" keys -> *
// (and the class-name keys of systemEnhancementSwapPreviews.templates) -> *
const norm = (p) => p.split('/').map((s, i, a) => (/^-?\d+$/.test(s) || /^-?\d+,-?\d+$/.test(s) || a[i - 1] === 'templates' ? '*' : s)).join('.');

function check(type, value, source, where) {
    const validate = validators[type];
    if (validate(value)) return;
    for (const e of validate.errors) {
        if (e.schemaPath.includes('/anyOf/')) continue; // a branch of an anyOf: the anyOf error itself says it
        let p = e.instancePath;
        if (e.keyword === 'required') p += '/' + e.params.missingProperty;
        const v = e.keyword === 'required' ? undefined : at(value, e.instancePath);
        const what = e.keyword === 'required' ? 'missing' : `got ${kind(v)}`;
        const key = `${type.replace('Wire', '').replace('Blueprint', 'Ship').toLowerCase()}${norm(p) || '.'}: ${what}`;
        let g = groups.get(key);
        if (!g) groups.set(key, (g = { count: 0, sources: new Set(), example: v === undefined ? undefined : JSON.stringify(v)?.slice(0, 120), where, expected: e.message }));
        g.count++;
        g.sources.add(source);
    }
}
function checkSystems(systems, source, where) {
    if (!systems || typeof systems !== 'object') return;
    for (const sys of Object.values(systems)) {
        if (!sys || typeof sys !== 'object') continue;
        const w = `${where} / ${sys.name ?? '?'}`;
        if (sys.fighter === true) {
            stats.crafts++;
            const { systems: inner, ...rest } = sys;
            check('WireCraft', rest, source, w);
            checkSystems(inner, source, w);
        } else {
            stats.systems++;
            const { systems: _inner, ...rest } = sys;
            check('WireSystem', rest, source, w);
        }
    }
}
function checkShip(ship, source, where, type = 'WireShip') {
    stats.ships++;
    const { systems, ...rest } = ship;
    const w = `${where} ${ship.phpclass ?? '?'}`;
    check(type, rest, source, w);
    checkSystems(systems, source, w);
}
function checkGamedata(data, source, where, onlyShip) {
    const { ships, ...rest } = data;
    check('WireGameData', rest, source, where);
    for (const s of Object.values(ships ?? {})) if (onlyShip === undefined || s.id === onlyShip) checkShip(s, source, where);
}

const dirs = (d) => (existsSync(d) ? readdirSync(d).sort() : []);
for (const game of dirs(path.join(corpus, 'games'))) {
    stats.games++;
    for (const f of dirs(path.join(corpus, 'games', game))) {
        const d = JSON.parse(readFileSync(path.join(corpus, 'games', game, f), 'utf8'));
        if (!d || !d.ships) continue; // {} (nothing new), {last_update}, a submit's {error}
        stats.gameReplies++;
        checkGamedata(d, 'games', `${game}/${f}`);
    }
}
for (const f of dirs(path.join(corpus, 'classes'))) {
    const all = JSON.parse(readFileSync(path.join(corpus, 'classes', f), 'utf8'));
    for (const [cls, variants] of Object.entries(all)) {
        stats.classes++;
        for (const [variant, text] of Object.entries(variants)) checkGamedata(JSON.parse(text), 'classes', `${cls} ${variant}`, 1);
    }
}
for (const f of dirs(path.join(corpus, 'blueprints'))) {
    if (!f.endsWith('.json')) continue;
    const file = JSON.parse(readFileSync(path.join(corpus, 'blueprints', f), 'utf8'));
    for (const [faction, classes] of Object.entries(file)) {
        for (const ship of Object.values(classes)) { stats.blueprints++; checkShip(ship, 'blueprints', `blueprint ${faction}`, 'WireBlueprint'); }
    }
}

const sorted = [...groups.entries()].sort((a, b) => b[1].count - a[1].count);
console.log(`corpus: ${stats.games} games (${stats.gameReplies} gamedata replies), ${stats.classes} classes, ${stats.blueprints} blueprints; ` +
    `checked ${stats.ships} ships, ${stats.systems} systems, ${stats.crafts} craft`);
console.log(`${sorted.length} mismatch groups, ${sorted.reduce((n, [, g]) => n + g.count, 0)} mismatches`);
if (report) {
    const out = sorted.map(([key, g]) => ({ key, count: g.count, sources: [...g.sources], expected: g.expected, example: g.example, where: g.where }));
    writeFileSync(path.join(root, 'tools/wire/report.json'), JSON.stringify(out, null, 1) + '\n');
}
if (update) {
    writeFileSync(baselineFile, JSON.stringify(Object.fromEntries(sorted.map(([k, g]) => [k, g.count])), null, 1) + '\n');
    console.log('baseline.json rewritten');
    process.exit(0);
}
const baseline = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, 'utf8')) : {};
const fresh = sorted.filter(([k]) => !(k in baseline));
const gone = Object.keys(baseline).filter((k) => !groups.has(k));
for (const k of gone) console.log(`gone (fixed? run --update): ${k}`);
for (const [k, g] of fresh) console.log(`NEW ${k}  x${g.count}  e.g. ${g.example ?? ''} at ${g.where}`);
console.log(fresh.length ? `FAIL: ${fresh.length} new mismatch groups` : 'ok: no new mismatch groups');
process.exit(fresh.length ? 1 : 0);
