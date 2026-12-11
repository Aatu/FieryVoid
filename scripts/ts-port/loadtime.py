"""Load-time reads in a flat.py factory: every `window.X` NOT inside a function body runs while the legacy file
loaded, when legacy read the PAGE global, so it must read the loader target instead (`target.X`).
usage: loadtime.py --list|--apply OUT.ts...   (after fix.py, which adds the `window.` prefixes)
"""
import re, sys, importlib.util
spec = importlib.util.spec_from_file_location('flat_mask', __import__('os').path.join(__import__('os').path.dirname(__file__), 'flat.py'))
src_mask = open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'flat.py')).read()
ns = {}; exec(src_mask[src_mask.index('def mask'):src_mask.index("src = re.sub")], {'re': re}, ns); mask = ns['mask']
apply = sys.argv[1] == '--apply'
for p in sys.argv[2:]:
    s = open(p).read(); m = mask(s)
    stack = []  # for each '{': is it a function body?
    hits = []
    fstart = m.index('export function create')
    for i, c in enumerate(m):
        if i < fstart: continue
        if c == '{':
            before = m[max(0, i - 200):i]
            isfn = bool(re.search(r'(\bfunction\b[^{;]*\)\s*(:\s*[\w<>\[\], |]+)?\s*$)|(=>\s*$)', before))
            stack.append(isfn)
        elif c == '}':
            stack.pop() if stack else None
        elif m.startswith('window.', i) and (i == 0 or not re.match(r'[\w$.]', m[i - 1])):
            # stack[0] is the factory's own body
            if not any(stack[1:]):
                hits.append(i)
    names = [re.match(r'window\.([\w$]+)', s[i:]).group(1) for i in hits]
    print(p, len(hits), sorted(set(names)))
    if apply:
        for i in sorted(hits, reverse=True): s = s[:i] + 'target.' + s[i + len('window.'):]
        open(p, 'w').write(s)
