#!/usr/bin/env python3
"""Drop `this: Any` from function expressions passed as call arguments where TS infers a real `this`
(jQuery .each/.filter/.on callbacks). Same-line probe fails when `this` is any/unknown or implicit.
Rounds: restore the innermost candidate spanning each error line; repeat until clean."""
import os, re, subprocess, sys, collections
ROOT = '/Users/aavariuttamaki/workspace/FieryVoid'
SRC = os.path.join(ROOT, 'source/public/client-ts')
os.chdir(ROOT)
ENV = dict(os.environ, PATH=os.path.expanduser('~/.local/node/bin') + ':' + os.environ['PATH'])

def skip_ws_back(s, i):
    while i >= 0 and s[i] in ' \t\r\n': i -= 1
    return i

def match_close(s, i, op, cl):
    """s[i] == op; return index of matching cl, skipping strings/comments roughly."""
    depth = 0; n = len(s); j = i
    while j < n:
        c = s[j]
        if c in '"\'`':
            q = c; j += 1
            while j < n and s[j] != q:
                if s[j] == '\\': j += 1
                j += 1
        elif s.startswith('//', j):
            j = s.find('\n', j)
            if j < 0: return -1
        elif s.startswith('/*', j):
            j = s.find('*/', j) + 1
        elif c == op: depth += 1
        elif c == cl:
            depth -= 1
            if depth == 0: return j
        j += 1
    return -1

files = []
for d, _, fs in os.walk(SRC):
    if '/dist' in d or d.endswith('/dist'): continue
    for f in fs:
        if f.endswith('.ts') and not f.endswith('.d.ts'): files.append(os.path.join(d, f))

orig = {}; cands = collections.defaultdict(list)  # file -> [dict]
pat = re.compile(r'function\s*[A-Za-z_$0-9]*\s*\(this: Any(, |\))')
for p in files:
    s = open(p).read(); orig[p] = s
    for m in pat.finditer(s):
        b = skip_ws_back(s, m.start() - 1)
        if b < 0 or s[b] not in '(,': continue
        po = s.index('(', m.start())
        pc = match_close(s, po, '(', ')')
        if pc < 0: continue
        bo = s.find('{', pc)
        if bo < 0 or s[pc+1:bo].strip() not in ('',) and not s[pc+1:bo].strip().startswith(':'): continue
        bc = match_close(s, bo, '{', '}')
        if bc < 0: continue
        cands[p].append(dict(start=s.count('\n', 0, m.start()) + 1, end=s.count('\n', 0, bc) + 1,
                             a0=po + 1, a1=po + 1 + len('this: Any' + (', ' if m.group(1) == ', ' else '')),
                             brace=bo, active=True, why=''))
total = sum(len(v) for v in cands.values())
print('candidates', total)

def render(p, probes):
    s = orig[p]
    edits = []
    for k, c in enumerate(cands[p]):
        if not c['active']: continue
        edits.append((c['a0'], c['a1'], ''))
        if probes:
            edits.append((c['brace'] + 1, c['brace'] + 1, " let __thisProbe%d: unknown extends typeof this ? 'ANYPROBE' : 0 = 0;" % k))
    for a, b, t in sorted(edits, reverse=True):
        s = s[:a] + t + s[b:]
    return s

def write_all(probes):
    for p in cands:
        open(p, 'w').write(render(p, probes))

err_re = re.compile(r'^(.*?)\((\d+),(\d+)\): error (TS\d+)')
def tsc():
    out = []
    for cfg in ('tsconfig.json', 'tests/client/tsconfig.json'):
        r = subprocess.run(['npx', 'tsc', '-p', cfg], capture_output=True, text=True, env=ENV)
        for line in r.stdout.splitlines():
            m = err_re.match(line)
            if m: out.append((os.path.normpath(os.path.join(ROOT, m.group(1))), int(m.group(2)), m.group(4)))
    return out

try:
    rnd = 0
    while True:
        rnd += 1
        write_all(True)
        errs = tsc()
        print('round', rnd, 'errors', len(errs))
        if not errs: break
        unpinned = 0
        for cs in cands.values():
            for c in cs: c['was'] = c['active']
        for f, line, code in errs:
            best = None
            for c in cands.get(f, []):
                if c['was'] and c['start'] <= line <= c['end'] and (best is None or c['start'] >= best['start']):
                    best = c
            if best: best['active'] = False; best['why'] = best['why'] or code
            else: unpinned += 1; print('  unpinned', f, line, code)
        if unpinned: raise SystemExit('unpinned errors')
    write_all(False)
    errs = tsc()
    print('final errors', len(errs))
    if errs: raise SystemExit('final not clean')
    for p, cs in sorted(cands.items()):
        n = sum(c['active'] for c in cs)
        if n: print('  %s: %d/%d' % (os.path.relpath(p, SRC), n, len(cs)))
    print('removed', sum(c['active'] for cs in cands.values() for c in cs), 'of', total)
    print('kept', collections.Counter(c['why'] for cs in cands.values() for c in cs if not c['active']))
except BaseException:
    for p in cands: open(p, 'w').write(orig[p])
    print('restored originals'); raise
