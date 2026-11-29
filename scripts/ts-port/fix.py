"""Fix compiler errors in a converted file, by position (see convert.py).

usage: fix.py FILE THISTYPE GLOBALS_JSON
- TS7006 (implicit any parameter): add `: Any` (wrapping bare arrow parameters).
- TS2683 (implicit any this): add `this: THISTYPE` to the nearest enclosing `function (`.
- TS2304/TS2552 (unresolved name): prefix `window.` ONLY if the name is a real client global;
  everything else is printed for hand review (a `var` that became a block-scoped `let`, say).
"""
import re, subprocess, sys, json

F, THIS, GJ = sys.argv[1], sys.argv[2], sys.argv[3]
GLOBALS = set(json.load(open(GJ)))
base = F.split('/')[-1]
out = subprocess.run(['npx', 'tsc', '-p', 'tsconfig.json', '--noEmit'], capture_output=True, text=True).stdout
text = open(F).read()
lines = text.split('\n')
offs = [0]
for l in lines: offs.append(offs[-1] + len(l) + 1)
edits = []; review = set()
for mt in re.finditer(r"/" + re.escape(base) + r"\((\d+),(\d+)\): error TS(\d+): (.*)", out):
    ln, col, code, msg = int(mt.group(1)), int(mt.group(2)), mt.group(3), mt.group(4)
    pos = offs[ln - 1] + col - 1
    name = re.match(r"(?:Cannot find name|Parameter) '([\w$]+)'|'([\w$]+)' only refers to a type", msg)
    if code in ('2304', '2552', '2693', '2592') and name:
        nm = name.group(1) or name.group(2)
        if nm in GLOBALS: edits.append((pos, pos, 'window.'))
        else: review.add((nm, ln))
    elif code == '7006' and name:
        n = name.group(1); j = pos + len(n)
        if text[j:].lstrip().startswith('=>'): edits.append((pos, j, '(' + n + ': Any)'))
        else: edits.append((j, j, ': Any'))
    elif code == '2683':
        k = text.rfind('function (', 0, pos)
        while k >= 0:
            b = text.find('{', k); d = 0; e = b
            while e < len(text):
                if text[e] == '{': d += 1
                elif text[e] == '}':
                    d -= 1
                    if d == 0: break
                e += 1
            if b < pos < e: break
            k = text.rfind('function (', 0, k)
        if k >= 0 and not text.startswith('function (this:', k):
            p = k + len('function (')
            edits.append((p, p, f'this: {THIS}' + ('' if text[p] == ')' else ', ')))
seen = set(); n = 0
for s, e, r in sorted(edits, key=lambda x: (-x[0], -x[1])):
    if s in seen: continue
    seen.add(s); text = text[:s] + r + text[e:]; n += 1
open(F, 'w').write(text)
print(f'{n} edits')
for nm, ln in sorted(review): print(f'  REVIEW unresolved {nm!r} at line {ln}')
