#!/usr/bin/env python3
"""tdz.py FILE.ts [FILE.ts ...] - `let`/`const` names that are mentioned EARLIER in the same function than
their declaration (batch 35: confirm.js's hangar dialogs).

Legacy `var` is hoisted: an inner function defined (or code run) before `var x = ...` sees `x` as
undefined. As `let`, the same read throws "Cannot access 'x' before initialization" (the temporal dead
zone). shadows.py and normdiff.py cannot see it. Each hit is a candidate to look at: when the earlier
mention can run before the declaration line, declare the name at the top of the function
(`let x: Any;`) and turn the declaration into an assignment.

Heuristic, text based: strings and comments are masked; mentions after `.` (properties), as object keys
(`x:`) and inside a nested function that declares the same name itself are skipped.
"""
import re
import sys


def mask(s):
    out = list(s)
    i, n = 0, len(s)
    while i < n:
        if s.startswith('//', i):
            j = s.find('\n', i)
            j = n if j < 0 else j
            for k in range(i, j):
                out[k] = ' '
            i = j
            continue
        if s.startswith('/*', i):
            j = s.find('*/', i + 2)
            j = n if j < 0 else j + 2
            for k in range(i, j):
                if s[k] != '\n':
                    out[k] = ' '
            i = j
            continue
        c = s[i]
        if c in '"\'`':
            j = i + 1
            while j < n and s[j] != c:
                if s[j] == '\\':
                    j += 1
                j += 1
            for k in range(i + 1, min(j, n)):
                if s[k] != '\n':
                    out[k] = ' '
            i = j + 1
            continue
        if c == '/' and re.search(r'[(=,:!&|?{};]\s*$', s[max(0, i - 20):i]):  # regex literal
            j = i + 1
            while j < n and s[j] not in '/\n':
                if s[j] == '\\':
                    j += 1
                j += 1
            for k in range(i + 1, min(j, n)):
                out[k] = ' '
            i = j + 1
            continue
        i += 1
    return ''.join(out)


FUNC_OPEN = re.compile(r'(\bfunction\b[^{;]*\)|=>)\s*(:\s*[\w<>\[\]|. ]+)?\s*$')


def function_body_start(m, pos):
    """Index of the '{' opening the innermost function body that contains pos."""
    depth = 0
    for i in range(pos - 1, -1, -1):
        ch = m[i]
        if ch == '}':
            depth += 1
        elif ch == '{':
            if depth:
                depth -= 1
            elif FUNC_OPEN.search(m[max(0, i - 300):i]):
                return i
    return 0


def match_brace(m, i):
    depth = 0
    for j in range(i, len(m)):
        if m[j] == '{':
            depth += 1
        elif m[j] == '}':
            depth -= 1
            if depth == 0:
                return j
    return len(m)


def check(path):
    src = open(path).read()
    m = mask(src)
    hits = []
    for d in re.finditer(r'\b(?:let|const)\s+([A-Za-z_$][\w$]*)', m):
        name = d.group(1)
        start = function_body_start(m, d.start())
        region = m[start:d.start()]
        for u in re.finditer(r'(?<![\w$.])' + re.escape(name) + r'(?![\w$])', region):
            after = region[u.end():u.end() + 3]
            if re.match(r'\s*:(?!:)', after) and not re.match(r'\s*:\s*Any', after):
                continue  # object key, or a type annotation on its own declaration
            # skip mentions inside a nested function that declares the name (param or let/var)
            p = start + u.start()
            inner = function_body_start(m, p)
            if inner != start:
                inner_text = m[inner:match_brace(m, inner)]
                header = m[max(0, inner - 300):inner]
                params = re.findall(r'\(([^()]*)\)\s*(?::[^{]*)?$', header)
                if re.search(r'\b(?:let|const|var)\s+' + re.escape(name) + r'\b', inner_text) or \
                        (params and re.search(r'(?<![\w$])' + re.escape(name) + r'(?![\w$])', params[-1])):
                    continue
            line = src.count('\n', 0, p) + 1
            decl_line = src.count('\n', 0, d.start()) + 1
            hits.append((line, decl_line, name))
            break
    hits += check_calls(src, m)
    for line, decl_line, name in hits:
        print(f'{path}:{line}: `{name}` mentioned before its declaration at line {decl_line}')
    return len(hits)


def check_calls(src, m):
    """The hoisting case: a nested named function reads a `let` of its enclosing function and is CALLED
    (directly, or through other nested functions) before that `let` line - e.g. a hoisted function
    declaration defined below the `let` but run by code above it."""
    hits = []
    seen = set()
    for d in re.finditer(r'\b(?:let|const)\s+([A-Za-z_$][\w$]*)', m):
        name = d.group(1)
        scope = function_body_start(m, d.start())
        if scope in seen and False:
            pass
        end = match_brace(m, scope)
        body = m[scope:end]
        # nested named functions directly in this scope
        funcs = {}
        for f in re.finditer(r'(?:\bfunction\s+([A-Za-z_$][\w$]*)\s*\(|\b(?:let|var|const)\s+([A-Za-z_$][\w$]*)(?:\s*:\s*\w+)?\s*=\s*function\b[^{]*?\()', body):
            fname = f.group(1) or f.group(2)
            ob = body.find('{', f.end())
            if ob < 0:
                continue
            if function_body_start(m, scope + f.start()) != scope:
                continue  # not directly in this scope
            fe = match_brace(body, ob)
            funcs[fname] = (ob, fe)
        if not funcs:
            continue
        ref = re.compile(r'(?<![\w$.])' + re.escape(name) + r'(?![\w$])(?!\s*:(?!:))')

        def reads_outer(a, b):
            header = body[max(0, a - 300):a]
            params = re.findall(r'\(([^()]*)\)\s*(?::[^{]*)?$', header)
            if params and re.search(r'(?<![\w$])' + re.escape(name) + r'(?![\w$])', params[-1]):
                return False  # its own parameter
            inner = body[a:b]
            if re.search(r'\b(?:let|const|var)\s+' + re.escape(name) + r'\b', inner):
                return False  # declares its own
            return bool(ref.search(inner))
        reads = {f: reads_outer(a, b) for f, (a, b) in funcs.items()}
        calls = {f: {g for g in funcs if g != f and re.search(r'(?<![\w$.])' + re.escape(g) + r'\s*\(', body[a:b])}
                 for f, (a, b) in funcs.items()}
        changed = True
        while changed:
            changed = False
            for f in funcs:
                if not reads[f] and any(reads[g] for g in calls[f]):
                    reads[f] = changed = True
        decl = d.start() - scope
        for f, (a, b) in funcs.items():
            if not reads[f]:
                continue
            for c in re.finditer(r'(?<![\w$.])' + re.escape(f) + r'\s*\(', body[:decl]):
                if any(fa <= c.start() <= fb for fa, fb in funcs.values()):
                    continue  # a call inside another nested function: covered by the chain above
                if re.search(r'function\s+$', body[max(0, c.start() - 12):c.start()]):
                    continue  # the definition itself
                line = src.count('\n', 0, scope + c.start()) + 1
                hits.append((line, src.count('\n', 0, d.start()) + 1, name + ' (via ' + f + ')'))
                break
    return hits


if __name__ == '__main__':
    total = sum(check(p) for p in sys.argv[1:])
    print(f'{total} candidate(s)')
