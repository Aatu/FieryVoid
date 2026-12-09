# widen.py (types track, sessions 17-18): FILE FROM TO PARAMRE : follow "Argument of type 'FROM' is not assignable to parameter of type 'TO'" errors in FILE,
# widen the callee's PARAMRE: TO parameter (declared in FILE) to FROM.
# Usage: python3 scripts/ts-port/widen.py systemEnhancements.ts ShipBlueprint Ship ship   (run from the repo root; repeats up to 8 rounds)
import re,subprocess,sys
rel,frm,to,param=sys.argv[1:5]; F='source/public/client-ts/'+rel; base=re.escape(rel.split('/')[-1])
for it in range(8):
    r=subprocess.run('yarn -s typecheck',shell=True,capture_output=True,text=True).stdout
    errs=re.findall(base+r"\((\d+),(\d+)\): error TS2\d+: (?:Argument of )?[Tt]ype '"+re.escape(frm)+r"' (?:is not assignable to parameter of type|is missing the following properties from type) '"+re.escape(to)+"'",r)
    if not errs: print('done after',it); break
    L=open(F).read().split('\n'); names=set()
    for ln,col in errs:
        pre=L[int(ln)-1][:int(col)-1]
        m=re.search(r'(\w+)\((?:[^()]|\([^()]*\))*$', pre)
        if m: names.add(m.group(1))
    s='\n'.join(L); n0=0
    for nm in names:
        s,k=re.subn(r'(\n\s+'+nm+r': function \w*\([^)]*?\b(?:'+param+r')): '+re.escape(to)+r'\b', r'\1: '+frm, s, count=1); n0+=k
        if not k: print('no decl in file for',nm)
    open(F,'w').write(s); print('iter',it,sorted(names),n0)
    if not n0: break
