# Mechanical port tools

Used for the big legacy files (TYPESCRIPT_CLIENT_LOG.md, batch 13 on). From the repo root:

1. `python3 scripts/ts-port/globals.py /tmp/globals.json` - the real client global names.
2. `python3 scripts/ts-port/convert.py SRC.js Name OUT.ts [--base Base --base-param BaseParam]` -
   the legacy IIFE as `export function createName(...)`: `this:`/parameter types, `var` -> `let`, an
   interface generated from fields and prototype methods. `--base` for a subclass whose prototype is
   `Object.create(Base.prototype)` at load time (the loader passes the base in). `--module 1` for a
   singleton module IIFE (private state, returns an object of functions): `createName()` returns that
   object, no interface. A legacy header that is only comments is kept; code after the IIFE is printed
   for porting by hand (batch 14: `DeploymentDock`'s four globals, `publishDeploymentDockGlobals`).
3. `python3 scripts/ts-port/fix.py OUT.ts Name /tmp/globals.json` (repeat until "0 edits") - fixes
   compiler errors by position: parameter types, callback `this`, and `window.` for unresolved names
   that ARE client globals. It REPORTS any other unresolved name: usually a `var` the legacy code used
   outside its block, which needs one function-level `let` by hand.
4. Declare new `window.X` globals in `legacyGlobals.d.ts` (still legacy) or `publish.ts` (ported).
5. `python3 scripts/ts-port/normdiff.py SRC.js OUT.ts Name` - the TS with types stripped, diffed
   against the legacy file: only the wrapper and deliberate, commented changes may remain.

6. `python3 scripts/ts-port/shadows.py OUT.ts` - every `let` that shadows a `let` of an enclosing block in
   the same function. Legacy code re-declaring a `var` in a nested block meant ONE variable; as `let` the inner
   one is new, so assignments no longer reach the outer one (batch 19: `doForcedPivot`, a real port bug). Look
   at each hit; where the outer value is read later, make the inner declaration a plain assignment.

11. `python3 scripts/ts-port/tdz.py OUT.ts...` - `let`/`const` names that code can reach BEFORE their declaration line
   (batch 35, confirm.js's hangar dialogs). Legacy `var` is hoisted: a function declared below `var x = ...` but called by
   code above it reads `x` as undefined; as `let` it throws "Cannot access 'x' before initialization". Reports direct
   earlier mentions and, the case that bit, nested named functions that read the name (directly or through other nested
   functions) and are called before the declaration. Text based, so look at each hit: same-named block variables in
   sibling blocks, calls only inside event handlers, and calls from methods that run after a module factory has finished
   are false positives. A real hit becomes `let x: Any;` at the top of the function plus an assignment.

Then check closures over loop variables (`let` gives one binding per iteration, `var` one shared),
write the comparison test, and run a mutation check.

Flat global scripts (no IIFE; the system and weapon class files, batch 21):

7. `python3 scripts/ts-port/flat.py SRC.js NameClasses OUT.ts` - the top level as `createNameClasses()` returning every
   top-level global in definition order (add the `target: Window` parameter). Reports mutable top-level vars: port
   them as `window.x` reads/writes. Then `fix.py OUT.ts Any globals.json` (named constructors need `this: Any` added
   by hand or regex first).
8. `python3 scripts/ts-port/loadtime.py --list|--apply OUT.ts` - `window.X` reads that run while the factory runs
   (outside any function body) become `target.X`: legacy read the page's global there.
9. `python3 scripts/ts-port/flatdiff.py SRC.js OUT.ts` - the normalising diff for these files.
Publish with `publishAll(target, createNameClasses(target))` in `publish.ts`; test by adding the file to
`tests/client/classfiles.compare.test.ts`.
10. `python3 scripts/ts-port/barelobby.py SRC.js OUT.ts NAME... [--apply]` - after `fix.py`, the bare reads of globals one
   page lacks (the lobby has no `weaponManager`, `webglScene`, `ew`, `hexagon`, `emStorm`) become `legacyBareGlobal('X')`:
   legacy threw a ReferenceError there, `window.X` would read undefined. Lines the TS up with the legacy file and changes
   only reads that were bare in legacy (`window.X` and `typeof X` in legacy stay). Check its edit count against a grep of
   legacy's bare reads (batch 24).
