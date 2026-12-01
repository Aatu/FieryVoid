#!/usr/bin/env node
// Types track session 25 (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): after `apply-types.mjs F.json`, puts `Any` back on the
// applied annotations the compiler objects to, round after round, until no error names one.
//
//   node scripts/ts-port/revert-on-errors.mjs F.json REVERTED.txt
//
// F.json is the apply-types.mjs input just applied, with `fnEndLine` per entry (caller-types.mjs writes it). For each
// `yarn typecheck` error, the entry blamed is the nearest one in the same file whose function spans the error line
// and whose parameter name is on that line (several errors on one parameter revert it once). Errors that name no
// entry (a loop over a newly typed array, a caller) are printed for a fix by hand. REVERTED.txt lists each revert with
// the error; F.after.json marks them (`reverted: true`). Only annotation text changes. Remove `import type` names
// left unused afterwards.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
const [applied, logFile] = process.argv.slice(2);
const TS = 'source/public/client-ts';
const entries = JSON.parse(fs.readFileSync(applied, 'utf8'));
const reverted = [];
const annot = (e, t) => new RegExp(`((?<![\\w$.])${esc(e.name)}\\??\\s*:\\s*)${esc(t)}(?=\\s*[,)=])`); const esc = (s) => s.replace(/[$|()[\]]/g, (c) => '\\' + c);
for (let round = 1; round < 20; round++) {
  let out = ''; try { execSync('yarn -s typecheck', { stdio: 'pipe', maxBuffer: 1 << 28 }); } catch (e) { out = e.stdout.toString(); }
  const errs = [...out.matchAll(/^source\/public\/client-ts\/(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/gm)].map((m) => ({ file: m[1], line: +m[2], msg: m[5] }));
  if (!errs.length) { console.log(`round ${round}: clean`); break; }
  let n = 0; const left = [];
  for (const err of errs) {
    const full = path.join(TS, err.file);
    const lines = fs.readFileSync(full, 'utf8').split('\n');
    // where each entry's annotation is now (only import lines were added above it)
    const shiftOf = (e) => { if (e.shift === undefined) { const re = annot(e, e.type); for (let d = 0; d < 40; d++) if (re.test(lines[e.line - 1 + d] || '')) { e.shift = d; break; } } return e.shift ?? 0; };
    const text = lines[err.line - 1];
    // live entries in this file, declared at or before the error line, whose name is on the error line; nearest first
    const cand = entries.filter((e) => e.file === err.file && e.revertedRound !== -1 && (!e.reverted || e.revertedRound === round) && e.line + shiftOf(e) <= err.line && err.line <= e.fnEndLine + shiftOf(e) && new RegExp(`(?<![\\w$.])${esc(e.name)}(?![\\w$])`).test(text)).sort((a, b) => b.line - a.line);
    const e = cand[0];
    if (!e) { left.push(err); continue; }
    if (e.reverted) continue; // already reverted for an earlier error this round
    const li = e.line + shiftOf(e) - 1;
    const re = new RegExp(`((?<![\\w$.])${esc(e.name)}\\??\\s*:\\s*)${esc(e.type)}(?=\\s*[,)=])`);
    if (!re.test(lines[li])) { left.push(err); continue; }
    lines[li] = lines[li].replace(re, '$1Any');
    fs.writeFileSync(full, lines.join('\n'));
    e.reverted = true; e.revertedRound = round; n++; reverted.push(`${e.file}:${e.line} ${e.fn}(${e.name}: ${e.type}) <- ${err.msg.slice(0, 120)}`);
  }
  console.log(`round ${round}: ${errs.length} errors, reverted ${n}, unmatched ${left.length}`);
  if (!n) { for (const l of left) console.log('  ' + l.file + ':' + l.line + ' ' + l.msg.slice(0, 160)); break; }
}
fs.writeFileSync(logFile, reverted.join('\n') + '\n');
fs.writeFileSync(applied.replace(/\.json$/, '.after.json'), JSON.stringify(entries, null, 1));
console.log(`${reverted.length} reverted, ${entries.filter((e) => !e.reverted).length} kept`);
