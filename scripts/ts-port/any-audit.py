#!/usr/bin/env python3
# Any audit (2026-12-03): sorts every `Any` in client-ts code (not types/, not dist/) into rough categories by
# line pattern and comment. Heuristic: a starting point for planning sessions, not a verdict per hole.
# Usage: python3 scripts/ts-port/any-audit.py [--examples CATEGORY-SUBSTRING]
import os, subprocess
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'source', 'public', 'client-ts')
out = subprocess.run(['git', 'grep', '-nw', 'Any', '--', '*.ts', '*.tsx', ':!types/', ':!dist/'],
                     cwd=root, capture_output=True, text=True).stdout
import re,sys,collections
rows=out.splitlines()
cat=collections.Counter(); grp=collections.defaultdict(collections.Counter); ex=collections.defaultdict(list)
def group(f):
    if f.startswith('UI/confirm'): return 'UI/confirm.ts'
    if f.startswith('UI/'): return 'UI/ (other)'
    if f.startswith('model/system/') or f.startswith('model/weapon/') or f.startswith('model/'): return 'model/ (classes)'
    if f.startswith('renderer/'): return 'renderer/'
    return 'top-level managers'
def code_part(s):
    s=re.sub(r"'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"",'""',s)
    i=s.find('//'); c=s if i<0 else s[:i]; cm='' if i<0 else s[i:]
    c=re.sub(r'/\*.*?\*/','',c)
    return c,cm
for r in rows:
    f,ln,src=r.split(':',2)
    c,cm=code_part(src)
    st=src.strip()
    n=len(re.findall(r'\bAny\b',c))
    if st.startswith('*') or st.startswith('/*') or n==0:
        k='comment-text (not a type)'; 
    elif re.search(r'type Any = any',c): k='alias definition'
    elif 'provisional' in cm: k='provisional'
    elif re.search(r'this: Any',c): k='class/literal `this`'
    elif re.search(r'\bjson\w*: Any|staticShip|blueprint\w*: Any',c): k='class `json`/blueprint'
    elif re.search(r'\(this as Any\)\[|as Any\)\[(key|i|k|name|prop|field)\]|prototype as Any|\(window as Any\)\.|window as Any\)\[',c): k='dynamic copy-by-name / window[name]'
    elif re.search(r'\b(e|ev|evt|event|ui|response|data|xhr|jqXHR|err|error|el|elem|graphics)\??: Any\b|getElementById|querySelector|\$\(|jQuery|\.on\(|as Any\)\.(src|value|style|hidden|checked)',c): k='DOM/jQuery/event/ajax'
    elif re.search(r'reus|narrowing|definite|assigned (only )?in|holds|then a|several kinds|union|or null|, or ',cm): k='legacy reuse / narrowing (commented)'
    elif cm.strip(): k='other commented (honest?)'
    elif re.search(r'(let|var|const) \w+: Any',c): k='uncommented local'
    elif re.search(r'\w+\??: Any',c) and '(' in c: k='uncommented param'
    elif re.search(r'as Any',c): k='uncommented cast'
    else: k='uncommented field/other'
    cat[k]+=n if n else 1 if k=='comment-text (not a type)' else n
    grp[group(f)][k]+=max(n,1) if k!='comment-text (not a type)' else 0
    ex[k].append(r[:170])
for k,v in cat.most_common(): print(f'{v:4} {k}')
print('total occurrences (excl comment-text):',sum(v for k,v in cat.items() if k!='comment-text (not a type)'))
print()
for g in grp: print(g, dict(grp[g].most_common()), sum(grp[g].values()))
if '--examples' in sys.argv:
    want = sys.argv[sys.argv.index('--examples') + 1]
    for k, v in ex.items():
        if want in k:
            print('\n'.join(v))
