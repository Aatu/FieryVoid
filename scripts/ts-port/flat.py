"""Convert a FLAT legacy script (top-level `var X = function X(...)`, `X.prototype.y = ...`, function
declarations; no IIFE) into `export function createName(): Record<string, Any>` (batch 21: the system
and weapon class files).

usage: flat.py SRC.js Name OUT.ts

- The legacy top level becomes the factory body, indented by 4. 'use strict' is dropped (modules are strict).
- Top-level `var X = function` -> `const X: Any = function`; other top-level `var x = v` (mutable globals) are
  REPORTED: port them by hand as `window.x` reads/writes (legacy code reads them through the global object).
- `var` inside functions -> `let` (run shadows.py and fix.py afterwards; fix.py reports a `var` used outside
  its block).
- Every top-level name is returned, in definition order, so the loader can publish them on the target.
  Same-file references stay local bindings (the same objects the loader publishes).
Then: fix.py OUT.ts Any globals.json until "0 edits", normdiff via flatdiff.py, shadows.py.
"""
import re, sys

src_path, name, out_path = sys.argv[1:4]
src = open(src_path).read()


def mask(s):
    """Blank out comments and strings (same length), so brace/keyword scans see code only."""
    out = list(s); i = 0; n = len(s)
    while i < n:
        c = s[i]
        if s.startswith('//', i):
            j = s.find('\n', i); j = n if j < 0 else j
            for k in range(i, j): out[k] = ' '
            i = j
        elif s.startswith('/*', i):
            j = s.find('*/', i + 2); j = n if j < 0 else j + 2
            for k in range(i, j):
                if s[k] != '\n': out[k] = ' '
            i = j
        elif c in '\'"`':
            j = i + 1
            while j < n and s[j] != c:
                if s[j] == '\\': j += 1
                j += 1
            for k in range(i + 1, min(j, n)):
                if s[k] != '\n': out[k] = ' '
            i = j + 1
        elif c == '/' and re.search(r'[=(,:!&|?;{}\n]\s*$', s[max(0, i - 20):i]) and not s.startswith('/*', i):
            # regex literal
            j = i + 1
            while j < n and s[j] != '/' and s[j] != '\n':
                if s[j] == '\\': j += 1
                j += 1
            for k in range(i + 1, min(j, n)): out[k] = ' '
            i = j + 1
        else:
            i += 1
    return ''.join(out)


src = re.sub(r"^\s*['\"]use strict['\"];?[ \t]*\n", '', src, count=1)
m = mask(src)

# depth of each position (0 = top level)
depth = [0] * (len(m) + 1); d = 0
for i, c in enumerate(m):
    depth[i] = d
    if c in '{([': d += 1
    elif c in '})]': d -= 1

names = []
edits = []
mutable = []
# Column 0 is not enough: legacy sometimes leaves a function body unindented (special.js's
# `var ship = this.ship;`), so a declaration counts as top level only at brace depth 0.
for mt in re.finditer(r'^var ([\w$]+)(\s*=\s*)function\b', m, re.M):
    if depth[mt.start()]: continue
    edits.append((mt.start(), mt.start() + len('var ' + mt.group(1)), 'const ' + mt.group(1) + ': Any'))
    names.append((mt.start(), mt.group(1)))
for mt in re.finditer(r'^function ([\w$]+)\s*\(', m, re.M):
    if depth[mt.start()]: continue
    names.append((mt.start(), mt.group(1)))
for mt in re.finditer(r'^var ([\w$]+)\b(?!\s*=\s*function\b)', m, re.M):
    if depth[mt.start()]: continue
    mutable.append(mt.group(1)); names.append((mt.start(), mt.group(1)))
# nested var -> let
for mt in re.finditer(r'\bvar\b', m):
    if depth[mt.start()] > 0:
        edits.append((mt.start(), mt.end(), 'let'))
for s, e, r in sorted(edits, key=lambda x: -x[0]):
    src = src[:s] + r + src[e:]

names = [n for _, n in sorted(names)]
body = '\n'.join(('    ' + l) if l.strip() else '' for l in src.rstrip('\n').split('\n'))
out = (
    '// eslint-disable-next-line @typescript-eslint/no-explicit-any\n'
    'type Any = any;\n\n'
    f'export function create{name}(): Record<string, Any> {{\n'
    f'{body}\n\n'
    '    return { ' + ', '.join(names) + ' };\n'
    '}\n'
)
open(out_path, 'w').write(out)
print(f'{name}: {len(names)} globals: {" ".join(names)}')
for v in mutable: print(f'  MUTABLE top-level var {v!r}: port by hand as window.{v}')
