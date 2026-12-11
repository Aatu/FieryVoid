"""normdiff.py for flat.py ports: legacy file vs TS factory, comments, types and the wrapper stripped.
usage: flatdiff.py SRC.js OUT.ts   - only commented, deliberate changes may remain."""
import re, difflib, sys
js, ts = open(sys.argv[1]).read(), open(sys.argv[2]).read()
ts = ts[ts.index('export function create'):]
def norm(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r'(?<![:"\'\\])//.*', '', s)
    s = re.sub(r"^\s*['\"]use strict['\"];?", '', s, flags=re.M)
    s = re.sub(r'\b(let|const|var)\b', 'V', s)
    s = re.sub(r'\b(window|target)\.', '', s)
    s = re.sub(r'this: Any(, )?', '', s)
    s = re.sub(r'(\w+)\??: Any(\[\])?(?= ?[,)=;])', r'\1', s)
    s = re.sub(r'\((\w+)\) =>', r'\1 =>', s)
    s = re.sub(r'^V (\w+): Any = ', r'V \1 = ', s, flags=re.M)
    s = re.sub(r'\((confirm) as Any\)', r'\1', s)
    return [re.sub(r'\s+', ' ', l).strip() for l in s.split('\n') if l.strip()]
for l in difflib.unified_diff(norm(js), norm(ts), lineterm='', n=0):
    if l.startswith(('---', '+++', '@@')): continue
    print(l[:170])
