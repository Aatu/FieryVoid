#!/usr/bin/env node
// Types for `Any` declarations of ANY name, from the properties used on them (types session 21): each existing type's
// own member list (read from its interfaces) is a candidate; a declaration whose used properties all lie in exactly
// one family's member list gets that family's type. Generic property sets that fit several families ({id, name},
// {type, turn}) get none. Writes apply-types.mjs input.
//
//   node scripts/ts-port/harvest.mjs '.*' --suggest --json ALL.json --json-all
//   node scripts/ts-port/match-types.mjs ALL.json OUT.json [--pass-on 'name=Type,...'] [--names RE] [--min-props N]
//
// Within a family: Ship in game files, ShipBlueprint in lobby-only files (and wherever a LobbyShipFields member is
// used); ShipSystem unless a Weapon-only member is used (Weapon) or a Fighter-only one (Fighter), or the variable is
// named weapon/fighter/craft. --pass-on types variables used with no property, by name (check them by signature).
// Prints every suggestion grouped by type and name, for review before applying.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const TS = path.join(ROOT, 'source/public/client-ts');
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
const all = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const nameRe = opt('--names') ? new RegExp('^(?:' + opt('--names') + ')$') : null;
const minProps = Number(opt('--min-props') ?? 1);

function members(file, iface) {
    const src = fs.readFileSync(path.join(TS, file), 'utf8');
    const m = src.match(new RegExp('export interface ' + iface + '\\b[^{]*\\{([\\s\\S]*?)\\n\\}'));
    if (!m) throw new Error(`no interface ${iface} in ${file}`);
    const out = new Set();
    for (const line of m[1].split('\n')) {
        const k = line.match(/^ {4}(?:readonly\s+)?(\w+)\??\s*[:(<]/);
        if (k) out.add(k[1]);
    }
    return out;
}
const union = (...sets) => new Set(sets.flatMap((s) => [...s]));
const shipData = members('types/ship.ts', 'ShipData');
const lobbyFields = members('types/ship.ts', 'LobbyShipFields');
const ship = union(shipData, members('model/ship.ts', 'Ship'));
const sysData = members('types/system.ts', 'ShipSystemData');
const sysMethods = members('types/system.ts', 'ShipSystemMethods');
const system = union(sysData, sysMethods);
const weapon = union(system, members('types/system.ts', 'WeaponData'), members('types/system.ts', 'WeaponMethods'));
const fighter = union(system, members('types/system.ts', 'FighterData'));
const entry = (n) => members('types/entries.ts', n);

const FAMILIES = [
    { name: 'ship', all: union(ship, lobbyFields) },
    { name: 'system', all: union(weapon, fighter) },
    ...['FireOrder', 'EWEntry', 'MovementEntry', 'DamageEntry', 'CriticalEntry', 'PowerEntry'].map((n) => ({ name: n, all: entry(n), type: n, from: 'types/entries' })),
];

// Pages per file (ported.json): lobby-only files take ShipBlueprint.
const ported = JSON.parse(fs.readFileSync(path.join(TS, 'ported.json'), 'utf8'));
const pages = new Map();
for (const page of ['game', 'lobby']) for (const legacy of Object.keys(ported[page] ?? {})) {
    const rel = legacy.replace(/^client\//, '').replace(/\.js$/, '.ts');
    if (!pages.has(rel)) pages.set(rel, new Set());
    pages.get(rel).add(page);
}
const lobbyOnly = (f) => { const p = pages.get(f); return !!p && p.has('lobby') && !p.has('game'); };

function pick(fam, d) {
    const used = d.props;
    if (fam.type) return { type: fam.type, from: fam.from };
    if (fam.name === 'ship') {
        if (lobbyOnly(d.file) || used.some((p) => !ship.has(p))) return { type: 'ShipBlueprint', from: 'model/ship' };
        return { type: 'Ship', from: 'model/ship' };
    }
    const wOnly = used.some((p) => !system.has(p) && weapon.has(p) && !fighter.has(p));
    const fOnly = used.some((p) => !system.has(p) && fighter.has(p) && !weapon.has(p));
    if (wOnly && fOnly) return null;
    if (wOnly || /^weapon$/i.test(d.name)) return used.every((p) => weapon.has(p)) ? { type: 'Weapon', from: 'model/shipSystem' } : null;
    if (fOnly || /^(fighter|craft)$/i.test(d.name)) return used.every((p) => fighter.has(p)) ? { type: 'Fighter', from: 'model/shipSystem' } : null;
    if (used.every((p) => system.has(p))) return { type: 'ShipSystem', from: 'model/shipSystem' };
    return null;
}

const passOn = {};
for (const e of (opt('--pass-on') ?? '').split(',').filter(Boolean)) { const [n, t] = e.split('='); passOn[n] = t; }
const FROM = { Ship: 'model/ship', ShipBlueprint: 'model/ship', ShipSystem: 'model/shipSystem', Weapon: 'model/shipSystem', Fighter: 'model/shipSystem' };
for (const f of FAMILIES) if (f.type) FROM[f.type] = f.from;

const out = [];
for (const d of all) {
    if (d.afterOptional || d.name === 'this' || d.name === 'json') continue;
    if (nameRe && !nameRe.test(d.name)) continue;
    let s = null;
    if (!d.props.length) {
        const t = passOn[d.name];
        if (t) s = { type: t, from: FROM[t], passOn: true };
    } else if (d.props.length >= minProps && !d.props.includes('[]')) {
        const fams = FAMILIES.filter((f) => d.props.every((p) => f.all.has(p)));
        if (fams.length === 1) s = pick(fams[0], d);
    }
    if (s) out.push({ ...d, type: s.type, from: s.from, passOn: !!s.passOn });
}
fs.writeFileSync(args[1], JSON.stringify(out, null, 1));
const groups = new Map();
for (const o of out) { const k = `${o.type} ${o.name}${o.passOn ? ' (pass-on)' : ''}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
console.log(`${out.length} suggestions`);
for (const [k, list] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    const props = new Map();
    for (const o of list) for (const p of o.props) props.set(p, (props.get(p) ?? 0) + 1);
    console.log(`${String(list.length).padStart(4)} ${k}  {${[...props].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, n]) => `${p}:${n}`).join(', ')}}`);
}
