#!/usr/bin/env python3
"""Turn a flat class file's constructor functions into ES classes (classes pilot B, 2026-12-02).

Usage: classify.py FILE.ts [--dry] [--from N] [--to M] [--other-parent]   (rewrites FILE in place; prints what it converted and what it left)
  --from/--to (1-based, inclusive; classes batch 10): convert only the globals whose header line is in that range;
  the others stay functions (unreported), and an in-range class a still-function one calls with `.call` stays one too.

Input is the shape flat.py produces:

    const X: Any = function X(this: Any, json: Any, ship: Ship) {
        P.call(this, json, ship);          // or window.P / target.P; more statements may follow
    };
    X.prototype = Object.create(target.P.prototype);
    X.prototype.constructor = X;
    X.prototype.m = function (a) { ... };  // methods, comments, blank lines
    X.NAME = value;                        // one-line statics

Output, per convertible X:

    class X extends target.P {
        declare static NAME: Any;
        constructor(json: Any, ship: Ship) {
            super(json, ship);
            ...rest of the old body
        }

        m(a) { ... }
    }
    (X.prototype as Any).field = value;    // prototype data fields: still assignments, before the key-order call
    legacyPrototype(X, ['constructor', 'm', 'field']);  // enumerable, legacy key order (methods and data fields)
    X.NAME = value;

Field rules (user, 2026-12-02): no class field initialisers; fields only as `declare`.

X is LEFT a constructor function (reported) when:
  - some other client file calls `X.call(`/`X.apply(` (an ES class throws when called without `new`);
  - its body doesn't start with the parent call, or the parent called is not the prototype's parent
    (e.g. legacy calls Pulse but inherits from Particle);
  - its tail holds anything but methods, prototype data fields, one-line statics, comments and blank lines.
A method assigned twice gets the LAST body at the FIRST key position (legacy assignment order); reported.
  - a same-file subclass that stays a function calls it with `.call` (checked to a fixed point).
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

HEADER = re.compile(r'^(\s*)const (\w+): Any = function(?:\s+(\w+))?\s*\(this: Any(?:, ([^)]*))?\) \{\s*$')  # anonymous `function (this: Any, …)` too: legacy `var X = function (` names it X (defensive FtrShield)
PROTO = re.compile(r'^\s*(\w+)\.prototype = Object\.create\(\s*((?:target\.|window\.)?)(\w+)\.prototype\s*\);\s*$')  # spaces inside the parens accepted (special EmBolter)
CTOR = re.compile(r'^\s*(\w+)\.prototype\.constructor =\s+(\w+);\s*$')
PARENT_CALL = re.compile(r'^\s*((?:window\.|target\.)?)(\w+)\.call\(\s*this(?:,\s*([^)]*?))?\s*\);\s*(//.*)?$')  # trailing comment kept (missile AmmoBombRack)
METHOD = re.compile(r'^(\s*)(\w+)\.prototype\.(\w+) = function(?: \w+)? ?\(([^)]*)\) ?\{(.*)$')
STATIC = re.compile(r'^\s*(\w+)\.([A-Za-z_]\w*)\s*=\s*(.*);\s*$')
STATIC_FN = re.compile(r'^(\s*)(\w+)\.([A-Za-z_]\w*) = function\b.*\{\s*$')  # a multi-line static method
RETURN = re.compile(r'^( *)return \{')  # the factory's return, at the class indent (a tab-indented `return {` in a method body is not it: supportWeapons)
DATA = re.compile(r'^(\s*)(\w+)\.prototype\.(\w+) = (?!function\b)(.*)$')


def balanced(text):
    return sum(text.count(c) for c in '([{') == sum(text.count(c) for c in ')]}')


def param_names(params):
    return [p.split(':')[0].strip().rstrip('?') for p in params.split(',') if p.strip()]


def external_callers(name, file):
    """Other client files that call NAME as a plain function."""
    out = subprocess.run(
        ['grep', '-rlE', '--exclude-dir=dist', '--exclude=*bundle*', '--exclude=*.min.js', r'(^|[^.[:alnum:]_])(window\.|target\.)?' + name + r'\.(call|apply)\(',
         'source/public/client', 'source/public/client-ts'],
        cwd=ROOT, capture_output=True, text=True).stdout.split()
    twin = str(Path(file).resolve().relative_to(ROOT)).replace('client-ts/', 'client/').replace('.ts', '.js')
    me = str(Path(file).resolve().relative_to(ROOT))
    # a legacy file with a client-ts twin is never loaded with the TS client (classes batch 13): its caller is the twin
    ported = lambda f: f.startswith('source/public/client/') and (ROOT / f.replace('client/', 'client-ts/', 1).replace('.js', '.ts')).exists()
    return [f for f in out if f not in (me, twin) and '/dist/' not in f and 'bundle' not in f and not f.endswith('.min.js') and not ported(f)]


def parse(lines):
    """Split the file into class blocks: dicts with start/end line indices and the parsed parts."""
    blocks = []
    i = 0
    while i < len(lines):
        m = HEADER.match(lines[i])
        if not m or (m.group(3) is not None and m.group(2) != m.group(3)):
            i += 1
            continue
        indent, name, params = m.group(1), m.group(2), m.group(4) or ''
        b = {'name': name, 'indent': indent, 'params': params, 'start': i, 'why': None}
        j = i + 1
        while j < len(lines) and lines[j].rstrip() not in (indent + '};', indent + '}'):  # `}` alone (defensive FtrShield)
            j += 1
        b['body'] = lines[i + 1:j]
        p = j + 1
        while p < len(lines) and not lines[p].strip():  # blank lines before the prototype line (defensive Shield)
            p += 1
        pm = PROTO.match(lines[p]) if p < len(lines) else None
        cm = CTOR.match(lines[p + 1]) if p + 1 < len(lines) else None
        if not pm or pm.group(1) != name or not cm or cm.group(1) != name or cm.group(2) != name:
            b['why'] = 'no prototype/constructor lines after the function'
            b['end'] = j + 1
            blocks.append(b)
            i = j + 1
            continue
        b['base'] = pm.group(2) + pm.group(3)
        b['baseName'] = pm.group(3)
        # tail: up to the next class header or the return
        k = p + 2
        while k < len(lines) and not HEADER.match(lines[k]) and not lines[k].startswith(indent + 'class ') and not (RETURN.match(lines[k]) and RETURN.match(lines[k]).group(1) == indent):  # an already-converted class ends the tail (batch 12: CnC)
            k += 1
        b['tail'] = (p + 2, k)
        b['end'] = k
        blocks.append(b)
        i = k
    return blocks


def plan_block(b, lines):
    if b['why']:
        return
    name, indent = b['name'], b['indent']
    body = [l for l in b['body']]
    first = next((n for n, l in enumerate(body) if l.strip()), None)
    pc = PARENT_CALL.match(body[first]) if first is not None else None
    if not pc:
        b['why'] = 'body does not start with a parent call'
        return
    b['calls'] = pc.group(2)
    b['superArgs'] = pc.group(3) or ''
    b['superComment'] = pc.group(4) or ''
    if pc.group(2) != b['baseName']:
        # --other-parent (classes batch 13): these parents' constructors only call Weapon (Torpedo: Ballistic, which only
        # calls Weapon), so calling one and inheriting another runs the same constructor; (ts-client-fixes fixed the 11 such weapons; fixes.parents.test.ts checks none are left.)
        if OTHER_PARENT and pc.group(2).replace('window.', '') in WEAPON_ONLY_PARENTS:
            b['superComment'] = f' // legacy calls {pc.group(2).replace("window.", "")} here (same constructor, classParents.test.ts){b["superComment"]}'
        else:
            b['why'] = f'calls {pc.group(2)} but inherits from {b["baseName"]}'
            return
    b['rest'] = body[first + 1:]
    # tail
    methods, statics, pending, order, data = [], [], [], [], []
    a, z = b['tail']
    n = a
    in_comment = False
    while n < z:
        line = lines[n]
        if in_comment or line.strip().startswith('/*'):
            in_comment = '*/' not in line
            pending.append(line)
            n += 1
            continue
        mm = METHOD.match(line)
        if mm and mm.group(2) == name and mm.group(1) == indent:
            after = mm.group(5)
            if after.rstrip().endswith('};') and after.count('{') + 1 == after.count('}'):  # one-liner
                inner = after.rstrip()[:-2]
                mlines = [f'{indent}{mm.group(3)}({mm.group(4)}) {{{inner}}}']
                n += 1
            else:
                e = n + 1
                while e < z and lines[e].rstrip() not in (indent + '};', indent + '}'):  # `}` alone (aoe); trailing spaces (customEscalation)
                    e += 1
                if e >= z:
                    b['why'] = f'method {mm.group(3)} has no closing line'
                    return
                mlines = [f'{indent}{mm.group(3)}({mm.group(4)}) {{{after}'.rstrip()] + lines[n + 1:e] + [indent + '}']
                n = e + 1
            while pending and not pending[0].strip():
                pending.pop(0)
            if mm.group(3) in order:
                # assigned twice: legacy keeps the key at the FIRST position with the LAST body
                at = order.index(mm.group(3))
                methods[at] = pending + mlines
                b.setdefault('twice', []).append(mm.group(3))
            else:
                order.append(mm.group(3))
                methods.append(pending + mlines)
            pending = []
            continue
        dm = DATA.match(line)
        if dm and dm.group(2) == name and dm.group(1) == indent and dm.group(3) != 'constructor':
            # prototype data field: kept as an assignment after the class, listed in legacyPrototype at its position
            e, text = n, line
            while not (balanced(text) and re.sub(r'\s*//[^\'"]*$', '', lines[e].rstrip()).endswith(';')):  # trailing `//` comment (batch 12: CnC.draftStateKeys)
                e += 1
                if e >= z:
                    b['why'] = f'data field {dm.group(3)} has no end'
                    return
                text += lines[e]
            if dm.group(3) in order:
                b['why'] = f'{dm.group(3)} assigned twice'
                return
            order.append(dm.group(3))
            while pending and not pending[0].strip():
                pending.pop(0)
            first_line = line.replace(f'{name}.prototype.', f'({name}.prototype as Any).', 1)
            data.append(pending + [first_line] + lines[n + 1:e + 1])
            pending = []
            n = e + 1
            continue
        sm = STATIC.match(line)
        if sm and sm.group(1) == name and '.prototype' not in line:
            statics.append((sm.group(2), pending + [line]))
            pending = []
            n += 1
            continue
        sm = STATIC_FN.match(line)
        if sm and sm.group(2) == name and sm.group(1) == indent:
            # multi-line static method (gravitic HypergravitonBlaster.isTransferOrder): kept as an assignment after the class
            e = n + 1
            while e < z and lines[e].rstrip() != indent + '};':
                e += 1
            if e >= z:
                b['why'] = f'static {sm.group(3)} has no closing line'
                return
            statics.append((sm.group(3), pending + lines[n:e + 1]))
            pending = []
            n = e + 1
            continue
        s = line.strip()
        if not s or s.startswith('//'):
            pending.append(line)
            n += 1
            continue
        b['why'] = f'unexpected tail line {n + 1}: {s[:60]}'
        return
    b['methods'], b['statics'], b['trailing'], b['order'], b['data'] = methods, statics, pending, order, data


def render(b):
    ind = b['indent']
    out = [f'{ind}class {b["name"]} extends {b["base"]} {{']
    for sname, _ in b['statics']:
        out.append(f'{ind}    declare static {sname}: Any;')
    out.append(f'{ind}    constructor({b["params"]}) {{')
    out.append(f'{ind}        super({b["superArgs"]});{b.get("superComment", "")}')
    out += [('    ' + l) if l.strip() else l for l in b['rest']]
    out.append(f'{ind}    }}')
    for m in b['methods']:
        out.append('')
        out += [('    ' + l) if l.strip() else '' for l in m]
    out.append(f'{ind}}}')
    for d in b['data']:
        out += d
    keys = ', '.join(repr(k) for k in ['constructor'] + b['order'])
    out.append(f'{ind}legacyPrototype({b["name"]}, [{keys}]);')
    for _, slines in b['statics']:
        out += slines
    out += b['trailing']
    return out


OTHER_PARENT = '--other-parent' in sys.argv
WEAPON_ONLY_PARENTS = {'Pulse', 'Particle', 'Plasma', 'Laser', 'Torpedo', 'Ballistic', 'Weapon'}


def main():
    file = sys.argv[1]
    dry = '--dry' in sys.argv
    lo = int(sys.argv[sys.argv.index('--from') + 1]) if '--from' in sys.argv else 1
    hi = int(sys.argv[sys.argv.index('--to') + 1]) if '--to' in sys.argv else 10 ** 9
    lines = Path(file).read_text().split('\n')
    blocks = parse(lines)
    for b in blocks:
        plan_block(b, lines)
        if not lo <= b['start'] + 1 <= hi:
            b['why'] = b['why'] or 'outside --from/--to'
            b['outside'] = True
            continue
        if not b['why']:
            ext = external_callers(b['name'], file)
            if ext:
                b['why'] = 'called as a function by ' + ', '.join(ext)
    # a same-file subclass that stays a function and calls a class with .call -> keep that class a function too
    changed = True
    while changed:
        changed = False
        for child in blocks:
            if child['why'] and child.get('calls'):
                for parent in blocks:
                    if parent['name'] == child['calls'] and not parent['why']:
                        parent['why'] = f'called by {child["name"]}, which stays a function'
                        changed = True
    out, pos = [], 0
    for b in blocks:
        if b['why']:
            continue
        out += lines[pos:b['start']]
        out += render(b)
        pos = b['end']
    out += lines[pos:]
    done = [b['name'] for b in blocks if not b['why']]
    print(f'converted {len(done)}: {" ".join(done)}')
    for b in blocks:
        if b.get('outside'):
            continue
        if b['why']:
            print(f'left {b["name"]}: {b["why"]}')
        elif b.get('twice'):
            print(f'{b["name"]}: assigned twice, last body kept at the first key position: {" ".join(b["twice"])}')
    if done and not any('legacyPrototype' in l for l in out if l.startswith('import')):
        for n, l in enumerate(out):
            if re.match(r"^import \{[^}]*\} from '[./]*legacyCompat';", l):
                out[n] = l.replace('{ ', '{ legacyPrototype, ', 1)
                break
        else:
            # no legacyCompat import yet: add one after the first import (or at the top)
            import os
            rel = os.path.relpath(ROOT / 'source/public/client-ts/legacyCompat', Path(file).resolve().parent)
            at = next((n + 1 for n, l in enumerate(out) if l.startswith('import ')), 0)
            out.insert(at, f"import {{ legacyPrototype }} from '{rel}';")
    if not dry:
        Path(file).write_text('\n'.join(out))
        fix_overrides(file)


def fix_overrides(file):
    """Add `override` where tsc asks for it (TS4114/TS4115: the base class has a member of that name)."""
    res = subprocess.run(['yarn', '-s', 'typecheck'], cwd=ROOT, capture_output=True, text=True).stdout
    rel = str(Path(file).resolve().relative_to(ROOT))
    hits = [int(m.group(1)) for m in re.finditer(re.escape(rel) + r'\((\d+),\d+\): error TS411[45]', res)]
    lines = Path(file).read_text().split('\n')
    for n in hits:
        lines[n - 1] = re.sub(r'^(\s*)(?=(?:static )?\w+\()', r'\1override ', lines[n - 1], count=1)
    Path(file).write_text('\n'.join(lines))
    print(f'override added on {len(hits)} methods')


if __name__ == '__main__':
    main()
