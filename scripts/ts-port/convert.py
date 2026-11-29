"""Mechanical legacy-IIFE -> TS factory conversion (see TYPESCRIPT_CLIENT_PLAN.md, batch 13).

usage: convert.py SRC NAME OUT [--base NAME --base-param PARAM] [--module 1] [--header FILE]

--module 1: a singleton module IIFE (private state, returns an object of functions) instead of a
constructor: the body becomes `export function createNAME() { ...; return {...}; }`, no interface
(the return type is inferred from the returned object, whose key order is kept).

Keeps the legacy structure: a constructor function with assigned (enumerable) prototype methods,
inside `export function createNAME(...)`. Adds `this:`/parameter types, `var` -> `let`, and an
interface generated from the constructor's fields and the prototype's methods. Globals are NOT
rewritten here: fix.py prefixes `window.` only for names the compiler can't resolve that really
are client globals, and reports anything else for hand review.
"""
import re, sys, json, os

args = sys.argv[1:]

src_path, T, out_path = args[0], args[1], args[2]
opts = dict(zip(args[3::2], args[4::2]))
base = opts.get('--base')
base_param = opts.get('--base-param')
src = open(src_path).read().rstrip('\n')


def mask(s):
    out = list(s); i = 0; n = len(s)
    while i < n:
        c = s[i]
        if s.startswith('/*', i):
            j = s.find('*/', i + 2); j = n if j < 0 else j + 2
            for k in range(i, j):
                if out[k] != '\n': out[k] = ' '
            i = j; continue
        if s.startswith('//', i) and (i == 0 or s[i - 1] != ':'):
            j = s.find('\n', i); j = n if j < 0 else j
            for k in range(i, j): out[k] = ' '
            i = j; continue
        if c in '\'"':
            j = i + 1
            while j < n and s[j] != c and s[j] != '\n':
                if s[j] == '\\': j += 1
                j += 1
            for k in range(i + 1, min(j, n)): out[k] = 'x'
            i = j + 1; continue
        if c == '`':
            j = i + 1
            while j < n and s[j] != '`':
                if s[j] == '\\': j += 1
                elif s.startswith('${', j):
                    depth = 0
                    while j < n:
                        if s[j] == '{': depth += 1
                        elif s[j] == '}':
                            depth -= 1
                            if depth == 0: break
                        j += 1
                j += 1
            i = j + 1; continue
        if c == '/' and i > 0:
            # regex literal after an operator/paren: skip to the closing slash
            k = i - 1
            while k >= 0 and s[k] in ' \t': k -= 1
            if k >= 0 and s[k] in '(,=:[!&|?{};':
                j = i + 1
                while j < n and s[j] != '/' and s[j] != '\n':
                    if s[j] == '\\': j += 1
                    elif s[j] == '[':
                        while j < n and s[j] != ']': j += 1
                    j += 1
                for k2 in range(i + 1, min(j, n)): out[k2] = 'x'
                i = j + 1; continue
        i += 1
    return ''.join(out)


def body_end(m, start):
    depth = 0
    for k in range(start, len(m)):
        if m[k] == '{': depth += 1
        elif m[k] == '}':
            depth -= 1
            if depth == 0: return k
    raise Exception('unbalanced from %d' % start)


def annotate(params, this_type=None):
    ps = [p.strip() for p in re.split(r',(?![^{]*\})', params) if p.strip()]
    res = []
    for p in ps:
        if p.startswith('{'):
            names = [x.strip().split('=')[0].strip() for x in p.strip('{} ').split(',')]
            res.append(p + ': { ' + '; '.join(f'{x}?: Any' for x in names) + ' }')
        elif p.startswith('...'):
            res.append(p + ': Any[]')
        elif '=' in p:
            nme, d = p.split('=', 1); res.append(f'{nme.strip()}: Any = {d.strip()}')
        else:
            res.append(f'{p}?: Any')  # optional: legacy callers often pass fewer arguments than declared
    if this_type: res.insert(0, f'this: {this_type}')
    return ', '.join(res)


m = mask(src)
lines = src.split('\n')
# --- wrapper ---
hm = re.search(r'^window\.' + T + r' = \(?function \(\) \{\n', src, re.M)
assert hm, 'no IIFE header'
prelude = src[:hm.start()]           # e.g. 'use strict', comments, window.x = ... before the IIFE
tail_m = re.search(r'\n\}\)?\(\)\)?;?[ \t]*(?:\n|$)', src[hm.end():])  # })(); }(); }());
assert tail_m, 'no IIFE end'
tail_start = hm.end() + tail_m.start()
after_iife = src[hm.end() + tail_m.end():]
if after_iife.strip():
    print('AFTER THE IIFE (port by hand into the same module):\n' + after_iife[:400] + ('...' if len(after_iife) > 400 else ''))
body = src[hm.end():tail_start]
bm = mask(body)

edits = []
module = opts.get('--module') == '1'
if not module:
    cm = re.search(r'\bfunction ' + T + r'\(([^)]*)\)\s*\{', bm)
    assert cm, 'no constructor'
    ctor_end = body_end(bm, cm.end() - 1)
    edits.append((ctor_end, ctor_end + 1, '} as unknown as ' + T + 'Constructor;'))
    edits.append((cm.start(), cm.end(), f'const {T} = function {T}({annotate(body[cm.start(1):cm.end(1)], T)}) {{'))

for mt in re.finditer(r'\bfunction (\w+)\(([^)]*)\)\s*\{', bm):
    if mt.group(1) == T: continue
    bstart = mt.end() - 1; bend = body_end(bm, bstart)
    uses_this = re.search(r'\bthis\b', bm[bstart:bend]) is not None
    edits.append((mt.start(2), mt.end(2), annotate(body[mt.start(2):mt.end(2)], (('Any' if module else T) if uses_this else None))))
for mt in re.finditer(r'(\w+)\.prototype\.(\w+) = function \w*\s*\(([^)]*)\)', bm):
    edits.append((mt.start(3), mt.end(3), annotate(body[mt.start(3):mt.end(3)], T if mt.group(1) == T else 'Any')))
for mt in re.finditer(r'(?<![\w.])' + T + r'\.(?!prototype)(\w+) = function \w*\s*\(([^)]*)\)', bm):
    edits.append((mt.start(2), mt.end(2), annotate(body[mt.start(2):mt.end(2)])))
for s, e, r in sorted(edits, key=lambda x: -x[0]):
    body = body[:s] + r + body[e:]

if base and base_param:
    body = re.sub(r'Object\.create\((?:window\.)?' + base + r'\.prototype\)', f'Object.create({base_param}.prototype)', body)

bm = mask(body)
out = []; last = 0
for mt in re.finditer(r'(?<![\w.$])var ', bm):
    out.append(body[last:mt.start()]); out.append('let '); last = mt.end()
out.append(body[last:]); body = ''.join(out)
body = re.sub(r'\blet (\w+) = \[\];', r'let \1: Any[] = [];', body)
body = re.sub(r'\blet (\w+) = \{\};', r'let \1: Any = {};', body)
body = re.sub(r'\blet (\w+) = null;', r'let \1: Any = null;', body)
body = re.sub(r'\bconst (\w+) = \[\];', r'const \1: Any[] = [];', body)
body = re.sub(r'\bconst (\w+) = \{\};', r'const \1: Any = {};', body)
# DOM lookups: legacy code treats the result as present and as the specific element it expects
body = re.sub(r'\b(let|const) (\w+) = (document\.(?:getElementById|querySelector|querySelectorAll|createElement|getElementsByClassName|getElementsByTagName)\()', r'\1 \2: Any = \3', body)

# --- interface ---
bm = mask(body)
methods = list(dict.fromkeys(re.findall(r'(?<![\w.])' + T + r'\.prototype\.(\w+) = ', bm)))
statics = list(dict.fromkeys(re.findall(r'(?<![\w.])' + T + r'\.(?!prototype\b)(\w+) = ', bm)))
fields = [f for f in dict.fromkeys(re.findall(r'\bthis\.(\w+)\s*=(?!=)', bm)) if f not in methods]
ext = f' extends {base}' if base else ''
iface = [f'export interface {T}{ext} {{']
iface += [f'    {f}: Any;' for f in fields]
iface += [f'    {mm}(...args: Any[]): Any;' for mm in methods]
if not base: iface.append('    [member: string]: Any;')
iface.append('}')
ctor = [f'export interface {T}Constructor {{', f'    new (...args: Any[]): {T};', f'    prototype: {T};']
ctor += [f'    {s}: Any;' for s in statics]
ctor.append('}')

params = f'{base_param}: {base}Constructor' if base_param else ''
header = open(opts['--header']).read() if '--header' in opts else ''
# A legacy header that is only comments (after 'use strict') is kept, below the port's own header.
pre_comments = '\n'.join(l for l in prelude.split('\n') if l.strip() not in ('"use strict";', "'use strict';")).strip()
if pre_comments and all(l.strip().startswith(('//', '/*', '*')) for l in pre_comments.split('\n') if l.strip()):
    header += "\n// --- The legacy file's header ---\n" + pre_comments + '\n'
    prelude = ''
imports = []
if base: imports.append(f"import type {{ {base}, {base}Constructor }} from './{base}';")
if module:
    code = header + "\n// eslint-disable-next-line @typescript-eslint/no-explicit-any\ntype Any = any;\n\n" + \
        f'export function create{T}() {{\n' + body + '\n}\n'
else:
    code = header + '\n'.join(imports) + ('\n' if imports else '') + "\n// eslint-disable-next-line @typescript-eslint/no-explicit-any\ntype Any = any;\n\n" + \
        '\n'.join(iface) + '\n\n' + '\n'.join(ctor) + '\n\n' + \
        f'export function create{T}({params}): {T}Constructor {{\n' + body + '\n}\n'
open(out_path, 'w').write(code)
print(f'{T}: {len(methods)} methods, {len(statics)} statics, {len(fields)} fields; prelude {len(prelude.strip().splitlines())} lines')
if prelude.strip().replace('"use strict";', '').replace("'use strict';", '').strip():
    print('PRELUDE (port by hand):\n' + prelude)
