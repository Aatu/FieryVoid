#!/usr/bin/env python3
"""Find `let X` declarations that shadow a `let X` in an enclosing block of the same function.

convert.py turns every `var` into `let`. Legacy code sometimes re-declares a `var` inside a nested block
(`var name = "a"; if (left) { var name = "b"; }`): with `var` both are ONE function-scoped variable, so the
inner assignment changes the outer value. As `let`, the inner one is a new block-local variable and the
outer value no longer changes (batch 19: doForcedPivot forced every left pivot as a right pivot).

Usage: python3 scripts/ts-port/shadows.py OUT.ts [MORE.ts ...]

Every hit needs a look: if the outer variable is read after the inner block (or the inner one is used
before its declaration), drop the inner `let` (plain assignment) with a comment. Harmless and common: an
inner loop reusing `i` inside an outer `for...in` / `for (let i ...)` whose `i` is not read afterwards.
Brace/regex based, not a parser: it can miss cases inside template strings or odd formatting.
"""
import re
import sys

total = 0
for path in sys.argv[1:]:
    src = open(path).read()
    src = re.sub(r'/\*.*?\*/', lambda m: '\n' * m.group(0).count('\n'), src, flags=re.S)
    stack = []  # one entry per open block: {'fn': opened a function body, 'names': let names declared in it}
    pending_fn = False
    pending_for = None
    for lineno, line in enumerate(src.split('\n'), 1):
        code = re.sub(r'//.*', '', line)
        code = re.sub(r'`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'', '""', code)
        for m in re.finditer(r'\bfunction\b|=>|\bfor\s*\(\s*let\s+([\w$]+)|[{}]|\blet\s+([\w$]+)', code):
            tok = m.group(0)
            if tok in ('function', '=>'):
                pending_fn = True
            elif tok == '{':
                stack.append({'fn': pending_fn, 'names': set(pending_for or [])})
                pending_fn = False
                pending_for = None
            elif tok == '}':
                if stack:
                    stack.pop()
            else:
                name = m.group(1) or m.group(2)
                shadow = False
                for block in reversed(stack):  # enclosing blocks, up to the function boundary
                    if name in block['names']:
                        shadow = True
                        break
                    if block['fn']:
                        break
                if m.group(1):
                    pending_for = [name]  # a for-loop header's let belongs to the loop body block
                elif stack:
                    stack[-1]['names'].add(name)
                if shadow:
                    total += 1
                    print(f'{path}:{lineno}: let {name} shadows an outer let | {code.strip()[:100]}')
print(f'{total} shadowing declaration(s)')
