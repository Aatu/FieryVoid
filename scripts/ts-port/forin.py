#!/usr/bin/env python3
"""Rewrite `for (let k in COLL) { let x = COLL[k]; ... }` loops to for...of (types track, behaviour-preserving edits).

Usage (from the repo root):
  python3 scripts/ts-port/forin.py COLL_REGEX VAR [--map] [--apply] [--files a.ts,b.ts]

  COLL_REGEX  regex for the collection expression, e.g. '(?:window\\.)?(?:this\\.)?gamedata\\.ships'
  VAR         loop variable name used when the body only indexes (`COLL[k].x`)
  --map       the collection is a PHP map (object) or either shape: `valuesOf(COLL)` (accessors.ts; import it)
  --apply     rewrite the safe loops in place; without it, only report

Arrays: files that only game.php loads get `for (const x of COLL)`; files the lobby also loads get
`Object.values(COLL)` (the lobby deletes entries, leaving holes: for...in skips them, for...of over the array
would yield undefined). Object.values is index order and a snapshot, like for...in over an array.

Reported, never rewritten (do by hand):
  KEY-USED   the key is used beyond `COLL[k]` (splice(k), arithmetic, comparisons)
  MUTATES    the body changes the collection (push/splice/delete/reassignment)
  VAR-DECL   the element is declared with `var` (function-scoped; may be read after the loop)
  NAME-CLASH the body already uses VAR for something else
  NO-BRACES  a single-statement loop body
  NESTED     inside a loop over the same collection rewritten in this pass (run the script again)
Brace matching ignores strings and comments only roughly: the compiler and the comparison tests are the check.
"""
import json
import os
import re
import sys

ROOT = 'source/public/client-ts/'
argv = sys.argv[1:]
flags, args = {}, []
while argv:
    a = argv.pop(0)
    if a == '--files':
        flags[a] = argv.pop(0)
    elif a.startswith('--'):
        flags[a.split('=')[0]] = a.split('=', 1)[1] if '=' in a else True
    else:
        args.append(a)
coll_re, var = args[0], args[1]
is_map, apply = '--map' in flags, '--apply' in flags

ported = json.load(open(ROOT + 'ported.json'))
lobby_files = {f.replace('client/', '', 1).replace('.js', '.ts') for f in ported.get('lobby', {})}

files = flags.get('--files')
if files:
    files = [ROOT + f for f in files.split(',')]
else:
    files = []
    for d, _, fs in os.walk(ROOT):
        if '/dist' in d or 'node_modules' in d:
            continue
        files += [os.path.join(d, f) for f in fs if f.endswith('.ts') and not f.endswith('.d.ts')]

HEAD = re.compile(r'for \((let|var|const) (\w+) in (' + coll_re + r')\)([ \t]*)(\{?)')
counts = {}
for path in sorted(files):
    rel = path[len(ROOT):]
    s = open(path).read()
    out, pos, changed = [], 0, False
    for m in HEAD.finditer(s):
        k, coll, brace = m.group(2), m.group(3), m.group(5)
        if m.start() < pos:  # nested inside a loop rewritten above (same collection): its own rewrite would overlap
            counts['NESTED'] = counts.get('NESTED', 0) + 1
            print(f"{'NESTED':10} {rel}:{s.count(chr(10), 0, m.start()) + 1} (rerun after this pass)")
            continue
        line = s.count('\n', 0, m.start()) + 1
        if not brace:
            kind = 'NO-BRACES'
            counts[kind] = counts.get(kind, 0) + 1
            print(f'{kind:10} {rel}:{line}')
            continue
        i, depth = m.end(), 1
        while depth:
            c = s[i]
            depth += (c == '{') - (c == '}')
            i += 1
        body = s[m.end():i - 1]
        idx = re.escape(coll) + r'\[' + k + r'\]!?'  # session 5 put `!` on some typed index reads
        others = len(re.findall(r'\b' + k + r'\b', body)) - len(re.findall(idx, body))
        mut = re.search(re.escape(coll) + r'\.(push|splice|pop|shift|unshift)\(|delete ' + idx + r'|' + re.escape(coll) + r'\s*=[^=]', body)
        # optional comment after the brace, then `let x = COLL[k];` on the next line
        dm = re.match(r'([ \t]*(?://[^\n]*)?\n)(\s*)(let|const|var) (\w+) = ' + idx + r';[ \t]*\n', body)
        name = dm.group(4) if dm else None
        if others:
            kind = 'KEY-USED'
        elif mut:
            kind = 'MUTATES'
        elif dm and dm.group(3) == 'var':
            kind = 'VAR-DECL'
        elif dm:
            rest = body[dm.end():]
            kind = 'DECL'
        else:
            kind = 'INDEX-ONLY'
            if re.search(r'\b' + var + r'\b', re.sub(idx, '', body)) or re.search(r'\b' + var + r'\b', coll):
                kind = 'NAME-CLASH'
        counts[kind] = counts.get(kind, 0) + 1
        if kind not in ('DECL', 'INDEX-ONLY'):
            print(f'{kind:10} {rel}:{line} key={k}')
            continue
        if not apply:
            continue
        v = name or var
        rest = body[dm.end():] if dm else body
        reassigned = re.search(r'\b' + v + r'\s*=[^=>]|\b' + v + r'\s*(\+\+|--)', rest)
        if is_map:
            it = f'valuesOf({coll})'  # model/accessors.ts: Object.values(c || {}) typed; `any` stays `any` (add the import)
        elif rel in lobby_files:
            it = f'Object.values({coll})'
        else:
            it = coll
        head = f"for ({'let' if reassigned else 'const'} {v} of {it}){m.group(4)}{{"
        nb = (dm.group(1) + rest) if dm else body
        nb = re.sub(idx, v, nb)
        out += [s[pos:m.start()], head, nb]
        pos, changed = i - 1, True
    if apply and changed:
        out.append(s[pos:])
        open(path, 'w').write(''.join(out))
print(' '.join(f'{k}:{v}' for k, v in sorted(counts.items())))
