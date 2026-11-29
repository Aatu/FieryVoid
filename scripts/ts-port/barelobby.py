#!/usr/bin/env python3
"""Bare reads of globals one page lacks -> legacyBareGlobal('X').

fix.py turns every bare client-global read into `window.X`. Where the global is missing on a page (the lobby has
no weaponManager, webglScene, ew, hexagon, emStorm), legacy's bare read throws a ReferenceError while `window.X`
reads undefined, so those must go through legacyBareGlobal('X') (TYPESCRIPT_CLIENT_LOG.md, batch 17). Legacy code
that wrote `window.X` itself, or `typeof X`, must stay as it is. This lines the TS up with the legacy file
(difflib on normalised lines) and rewrites only the occurrences that were bare in legacy.

usage: barelobby.py LEGACY.js OUT.ts NAME [NAME ...] [--apply]
"""
import difflib, re, sys

args = [a for a in sys.argv[1:] if a != '--apply']
apply = '--apply' in sys.argv
src, out, names = args[0], args[1], args[2:]
L = open(src).read().split('\n')
T = open(out).read().split('\n')


def norm(s):
    s = s.strip()
    s = re.sub(r'\bwindow\.', '', s)
    s = re.sub(r'\btarget\.', '', s)
    s = re.sub(r'legacyBareGlobal\(\'(\w+)\'\)', r'\1', s)
    s = re.sub(r':\s*Any\b', '', s)
    s = re.sub(r'\(confirm as Any\)', 'confirm', s)
    s = re.sub(r'\bthis,\s*', '', s) if s.startswith('const ') else s
    s = re.sub(r'\b(let|const|var)\b', 'V', s)
    s = s.replace('!', '')
    return re.sub(r'\s+', '', s)


sm = difflib.SequenceMatcher(None, [norm(x) for x in L], [norm(x) for x in T], autojunk=False)
pairs = {}
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        pairs[b + k] = a + k

edits = unmatched = 0
for ti, line in enumerate(T):
    for name in names:
        if not re.search(r'(?<![\w.])window\.' + name + r'\b', line):
            continue
        if ti not in pairs:
            print(f'{out}:{ti + 1}: UNMATCHED {line.strip()[:100]}')
            unmatched += 1
            continue
        leg = L[pairs[ti]]
        # legacy occurrences in order: True = bare (and not under typeof)
        kinds = []
        for m in re.finditer(r'(?<![\w$])(window\.)?' + name + r'\b', leg):
            if leg[:m.start()].endswith('.') and not m.group(1):
                continue
            bare = not m.group(1) and not re.search(r'typeof\s+$', leg[:m.start()])
            kinds.append(bare)
        occ = list(re.finditer(r'(?<![\w.])window\.' + name + r'\b', line))
        if len(occ) != len(kinds):
            print(f'{out}:{ti + 1}: COUNT MISMATCH {line.strip()[:100]}  <->  {leg.strip()[:100]}')
            unmatched += 1
            continue
        new = line
        for m, bare in reversed(list(zip(occ, kinds))):
            if bare:
                rep = f"legacyBareGlobal('{name}')"
                if new[m.end():m.end() + 1] in ('.', '['):
                    rep = f'({rep} as Any)'  # member access on the unknown it returns
                new = new[:m.start()] + rep + new[m.end():]
                edits += 1
        T[ti] = new
        line = new

if apply:
    s = '\n'.join(T)
    if edits and 'legacyBareGlobal }' not in s and "import { legacyBareGlobal" not in s:
        s = s.replace("// eslint-disable-next-line @typescript-eslint/no-explicit-any\ntype Any",
                      "import { legacyBareGlobal } from '../../legacyCompat';\n\n// eslint-disable-next-line @typescript-eslint/no-explicit-any\ntype Any", 1)
    open(out, 'w').write(s)
print(f'{out}: {edits} edits, {unmatched} to look at')
