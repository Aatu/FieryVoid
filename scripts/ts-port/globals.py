"""Write the set of real client global names (what fix.py may prefix with `window.`) to a JSON file.

usage: python3 scripts/ts-port/globals.py OUT.json   (run from the repo root)
"""
import re, glob, json, sys
names = set()
for f in glob.glob('source/public/client/**/*.js', recursive=True):
    if 'legacy.bundle' in f or '/lib/' in f: continue
    s = open(f, errors='ignore').read()
    names |= set(re.findall(r'^\s*window\.([A-Za-z_$][\w$]*)\s*=', s, re.M))
    names |= set(re.findall(r'^(?:var|let|const|function|class)\s+([A-Za-z_$][\w$]*)', s, re.M))
for page in json.load(open('source/public/client-ts/ported.json')).values():
    if isinstance(page, dict):
        for gl in page.values(): names |= {g.split('.')[0] for g in gl}
names |= {'jQuery', '$', 'THREE', 'ajaxInterface', 'infowindow', 'confirm', 'botPanel'}
json.dump(sorted(names), open(sys.argv[1], 'w'))
print(len(names), 'names')
