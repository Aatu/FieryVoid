import re, difflib, sys
js_path, ts_path, T = sys.argv[1:4]
ts = open(ts_path).read(); js = open(js_path).read()
ts = ts[ts.index('export function create' + T):]
def norm(s):
    s = re.sub(r'\b(let|const|var)\b', 'V', s)
    s = re.sub(r'window\.', '', s)
    s = re.sub(r'this: \w+,? ?', '', s)
    s = re.sub(r'(\w+)\??: (Any|number|string|ThreeObject|boolean)(\[\])?(?= ?[,)=;])', r'\1', s)
    s = re.sub(r'\.\.\.(\w+): Any\[\]', r'...\1', s)
    s = re.sub(r'\((\w+)\) =>', r'\1 =>', s)
    s = re.sub(r' as unknown as \w+Constructor', '', s)
    s = re.sub(r'\(\w+ as Any\)', lambda m: m.group(0)[1:].split(' as ')[0], s)
    return [l.strip() for l in s.split('\n') if l.strip()]
for l in difflib.unified_diff(norm(js), norm(ts), lineterm='', n=0):
    if l.startswith(('---', '+++', '@@')): continue
    print(l[:170])
