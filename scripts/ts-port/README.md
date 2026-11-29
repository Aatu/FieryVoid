# Mechanical port tools

Used for the big legacy files (TYPESCRIPT_CLIENT_PLAN.md, batch 13 on). From the repo root:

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

Then check closures over loop variables (`let` gives one binding per iteration, `var` one shared),
write the comparison test, and run a mutation check.
