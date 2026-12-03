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

## Types track (TYPESCRIPT_CLIENT_LOG.md, Phase 2)
Node scripts (`~/.local/node/bin`). TypeScript 7 has no JS compiler API, so `harvest.mjs` parses with rolldown's oxc
parser (`rolldown/parseAst`): syntax only, the compiler is the check afterwards.

11. `node scripts/ts-port/harvest.mjs '<name regex>' [--min N] [--files] [--decls] [--where prop]` - every property
   read / written / called on variables with those names, with pages (game / lobby / both / support, from
   `ported.json`) and how the variables are declared. Same-named things that differ (a `target` that is a ship or the
   publish window; a lobby `ship` that is a blueprint) show up as odd property mixes: give them their own types.
12. `node scripts/ts-port/harvest.mjs '<name regex>' --suggest [--json FILE]` - for each declaration annotated `Any`,
   the properties used on THAT variable (scope-resolved) and a type from `RULES` in the script (extend it per type
   session). Variables only passed on show `{}`: they wait until their callees are typed. Parameters after an optional
   parameter are not suggested (typing drops the converter's `?`, which is only legal before every optional one).
13. `node scripts/ts-port/apply-types.mjs FILE [--only Type,...] [--dry] [--keep-optional]` - writes the suggestions
   in, drops their `?` (`--keep-optional` keeps every `?`: `x?: Any` -> `x?: T`, for parameters whose bodies guard
   them; types session 25), adds `import type` lines (an entry's `imports: [{type, from}]` list for a union). Then `yarn typecheck` and fix only what it reports (a wider type, a `// TYPE-ODDITY:`
   note plus cast). `yarn build` must leave the JS in `dist/` unchanged (only source maps differ).
14. Real data: `docker compose exec -T php php -d apc.enable_cli=1 /usr/src/current/scripts/ts-port/dump-gamedata.php
   [N | id,id] | node scripts/ts-port/survey.mjs --out survey.json` (every non-lobby local game as each player and a
   spectator, read-only; about 5 s), then `node scripts/ts-port/survey.mjs survey.json [--root 'ships[]'] [--depth N]
   [--grep RE]`: per field path, presence when the parent is present, value kinds (`numstr` = numeric string) and
   small value sets. Keep the survey file out of the repo (scratch).
15. `harvest.mjs` options for a type session: `--pages game,both` (skip lobby-only and support files), `--pass-on 'name=Type@from,...'` (a type for variables only passed on; session 14), `--props-json F`
   (the usage per property, for 16) and `--rules F` (a rule built from the interface's own field list, tried first).
16. `node scripts/ts-port/draft-interface.mjs NAME props.json survey.json 'ships[]' 'blueprints[]' [--methods FILE.ts]`
   - a draft interface for review: each used property typed from the data (with presence and kinds), methods,
   `client-set` fields (written by the client, never in the data) and `usage only` ones (usually a misnamed variable:
   in `baseSystems.ts` a `ship` is often a fighter). The dumper now also emits each game's blueprints
   (`window.staticShips`, flattened under `blueprints[]`): a game ship is the blueprint with the server JSON over it.
17. `python3 scripts/ts-port/forin.py COLL_REGEX VAR [--map] [--files a.ts,b.ts] [--apply]` - rewrites
   `for (let k in COLL) { let x = COLL[k]; ... }` to for...of (types track, behaviour-preserving edits; see the script's
   docstring). Arrays: `for (const x of COLL)` in game-only files, `Object.values(COLL)` in files the lobby also loads
   (the lobby `delete`s fleet entries, leaving holes); maps: `Object.values(COLL || {})`. Reports what it leaves for
   hand work (key used, collection mutated, `var` element, name clash, nested). Brace matching is rough (braces in
   strings/comments): check the insert/delete balance of the diff, never trust a rewrite inside a comment, and add
   `|| []` where for...in tolerated a missing collection (session 9: test fixtures probe `{}` ships).
18. `source/public/client-ts/model/accessors.ts` - named helpers for recurring index reads (types session 10): use one instead
   of `!` (see the ts-port skill's decision rules). They must return exactly what the replaced read returned, including
   the TypeError message on a missing list (read `.length` first where the old loop did).

19. Methods whose return type infers to `any` (types session 16): `npx tsc -p tsconfig.json --declaration
   --emitDeclarationOnly --noEmit false --outDir SCRATCH/dts` (ignore its rootDir / private-name errors; the files are
   written), then `grep -rcE '\)(: | => )any;' SCRATCH/dts`. Most come from the `window.<manager>` inference cycle, so an
   explicit return annotation fixes them and is checked against the body.
20. `python3 scripts/ts-port/widen.py FILE FROM TO PARAM_REGEX` - follows the compiler's "FROM is not assignable to TO"
   errors in FILE (e.g. `ShipBlueprint` -> `Ship` where the lobby calls shared code, `ShipSystem` -> `Weapon` where a
   predicate is called with any system) and widens the callee's parameter declared in FILE, round after round.
21. `node scripts/ts-port/untype-callbacks.mjs [--dry] [--files a.ts,b.ts] [--report FILE]` (types session 20) - drops
   `: Any` from callback parameters (a function or arrow written as a call argument; plain identifier parameters, not
   `this`, optional, default or rest) where TypeScript infers a real type from the receiver. Loop: remove every
   candidate's annotation and put a same-line probe into its callback (`let __anyProbeN: unknown extends typeof x ?
   'ANYPROBE' : 0 = 0;`, failing when `x` infers `any`/`unknown`), run tsc on both tsconfigs, put back the probed
   parameter or every candidate of the innermost callback (else call) holding an error, repeat until clean, then write
   without probes and check again. Rerun it after a types session: as receivers get typed, more callbacks qualify.
   Only `: Any` text is removed, so the dist JS stays byte-identical. `--report` lists each candidate, removed or kept
   and why (TS7006 = the receiver is untyped, so the callback isn't contextually typed).
   Since types session 22 each report line also carries, tab-separated, `recv=<receiver> <.method>` (`R.forEach(cb)`
   -> R, `$.each(R, cb)` -> R, else the callee) and `origin=<where R's root is declared>` (nearest parameter / variable
   / function of that name with its annotation or initialiser, `this`, or `global X`). Syntactic only; group the kept
   lines by receiver or origin to rank what to type next, e.g. `grep -v REMOVED R | awk -F'\t' '{print $3}' | sort |
   uniq -c | sort -rn`.
22. `node scripts/ts-port/match-types.mjs ALL.json OUT.json [--pass-on 'name=Type,...'] [--names RE]` (types session 21) -
   input from `harvest.mjs '.*' --suggest --json ALL.json --json-all`. Types `Any` declarations of any name from the
   properties used on them: each existing type family's member list is read from its own interfaces (Ship/ShipBlueprint,
   ShipSystem/Weapon/Fighter, the entry types); a declaration whose properties fit exactly one family gets its type.
   Prints suggestions grouped by type and name: review them (jQuery `{data}`, `{x, y}` points, client-built literals
   and same-named records fit by accident) and filter OUT.json before `apply-types.mjs`.
23. `node scripts/ts-port/required-params.mjs [--dry] [--files a.ts,b.ts] [--report FILE]` (types session 24) - drops
   the converter's needless `?` from a LEADING run of a function's trailing optional parameters, so the harvest no
   longer skips them as "after an optional parameter". A parameter the body guards (`=== undefined`, `== null`,
   `typeof x`, `x ||`, `x ??`, `x &&`, `x ?`, `x?.`, `!x`, `if (x)`) keeps its `?`, and so does every one after it
   (a body reading `arguments` keeps all): the guard is the sign some (unchecked, legacy) caller omits it. tsc's
   TS2554/TS2555 "Expected N arguments, but got M" errors point at the callee's name (also `f.call(this, ..)`,
   `new a.B(..)`, `super(..)`): parameter M onwards of every candidate of that name gets its `?` back; a TS2345 on an
   argument puts back the enclosing callee's run. Repeats until clean. Only `?` characters change, so dist JS stays
   byte-identical; check with `cmp <(git show HEAD:F | tr -d '?') <(tr -d '?' < F)` per changed file. Then rerun 22
   and 21: the newly required parameters can be typed.
24. `node scripts/ts-port/caller-types.mjs OUT.json [--report FILE] [--files a.ts,b.ts] [--names RE]` (types session 25)
   - types `Any` parameters of named functions from the argument types their TS callers pass. TypeScript 7 has no JS
   API, so it asks tsc through probes, in layers holding one parameter per function name (tsc reports only the first
   bad argument of a call): run A turns each annotation into a unique branded `__P_N` (declared in a temporary
   `client-ts/__probe.d.ts`) and reads "Argument of type 'X' ... '__P_N'" at call arguments (errors elsewhere, e.g.
   from assignments in the body, are ignored); run B turns them into `never` (and drops the `?` up to that
   parameter: `never | undefined` would let `any` through) to catch `any` arguments, mapped to the callee by name and
   argument index (`f.call(t, ..)` / `f.bind(t, ..)` shift by one). Files are restored and compared after each run;
   ~16 s for all ~3,800 parameters. A suggestion needs at least one typed caller, no `any` / `unknown` / probe
   argument, no `.apply` or `@ts-expect-error` call of that name (`hidden`), no reassignment in the body, and only
   primitives (literals widened), `null`, exported client-ts types, DOM types or arrays of them (subtypes folded by
   `extends`). Calls through untyped receivers (`window.*`) and still-legacy callers are invisible: the report's
   `calls=SEEN/NAMED` shows how many calls of that name it saw. Review, then give lobby-loaded files `ShipBlueprint`
   for `Ship` (the compiler's errors show which bodies read game-only fields), apply with 13, then 25. Rerun after a
   round: newly typed parameters type their own call sites (session 25: 474 then 51 more).
   `--any-args FILE` (types session 26): every `any` argument run B found, as `file:line:col<TAB>callee#param<TAB>argument
   text`, to rank what feeds `any` into parameters, e.g. `awk -F'\t' '{print $2}' FILE | sort | uniq -c | sort -rn` (by
   callee) or the same over `$3` (by expression).
25. `node scripts/ts-port/revert-on-errors.mjs F.json REVERTED.txt` (types session 25) - after applying F.json, puts
   `Any` back on the entries the compiler objects to (the nearest entry whose function spans the error line and whose
   name is on it), round after round; prints the errors it can't pin on an entry, for a fix by hand. Then remove
   `import type` names left unused.
26. `python3 scripts/ts-port/untype-this.py` (types session 29) - drops `this: Any` from function expressions written as
   call arguments (jQuery `.each` / `.filter` / `.on` callbacks, which type `this` as the element) where TypeScript
   infers a real `this`. Same loop as 21: remove every candidate's annotation, put a same-line probe after its `{`
   (fails when `this` is `any` / `unknown`, or implicit through an untyped receiver: TS2683), run tsc on both
   tsconfigs, put back the innermost candidate spanning each error line, repeat until clean, then write without probes
   and check again. Only `this: Any` text is removed. Restores every file if it stops on an error it can't pin. Rerun
   it after receivers get typed (session 29: 70 of 124).

28. `python3 scripts/ts-port/classify.py FILE.ts [--dry] [--from N --to M] [--other-parent]` (classes pilot B) - turns a flat class file's constructor
   `--from/--to` (batch 10): only the globals whose header line is in that 1-based range convert; a class an out-of-range function `.call`s stays a function. `--other-parent` (batch 13): a global that calls Pulse/Particle/Plasma/Laser/Torpedo/Ballistic/Weapon but inherits another of them extends the inherited one (same constructor). On ts-client-fixes those 11 weapons were made to call and inherit one parent (`fixes.parents.test.ts`), and `classParents.test.ts` was retired. `.call` callers in legacy files with a client-ts twin are ignored. The rest:
   functions (flat.py shape: `const X: Any = function X(...) { P.call(this, ...); ... }`, `Object.create`, assigned
   methods, one-line statics) into `class X extends P { constructor(...) { super(...); ... } m() {...} }` +
   `legacyPrototype(X, ['constructor', ...methods])` + statics after the class (`declare static`). Since classes
   batch 1: `function  X(` with extra spaces is accepted; prototype data fields (`X.prototype.f = value;`, multi-line
   too) stay assignments after the class, before `legacyPrototype`, and are listed at their legacy key position; a
   method assigned twice gets the last body at the first key position (reported); a missing `legacyCompat` import is
   added; `X.prototype.constructor =  X` with extra spaces is accepted. Leaves a function
   (and says why) when another client file calls `X.call(`/`X.apply(`, the body doesn't start with the parent call (a trailing `//` comment on it is kept, batch 4) or
   calls another parent than it inherits from, the tail holds other statements, or a same-file subclass left a
   function calls it. Then runs `yarn typecheck` and adds `override` where tsc asks (needs node on PATH). Remaining
   tsc errors are fixed by hand, type-only.

## Comparison tests (the test-dependability audit, TYPESCRIPT_CLIENT_LOG.md section 5)

27. `node scripts/ts-port/mutate.mjs tests/client/mutations/X.compare.json [...] [--mode boundary|strict|both] [--only text]`
   (2026-12-02) - runs a SAVED mutation list: one JSON per test file (`{ test, mutations: [{ label, kind, file, old,
   new, note?, occurrence? }] }`), each mutation applied alone, only that test run (`FV_LOG_MODE=strict` for strict),
   the file restored and checked byte-for-byte; a baseline per mode first. Kinds: `bug` must be CAUGHT in every mode,
   `refactor` (internal calls only) must be MISSED in boundary mode, `equivalent` MISSED everywhere. Prints
   CAUGHT/MISSED per mode and marks anything not as its kind says with `(!)` (exit 1). `old` must be unique in the
   file (or give `occurrence`). A change in several places (a rename with its call sites, an inlined or split helper)
   uses `edits: [{ file, old, new, all?, occurrence? }]`, applied together; `all: true` replaces every occurrence. A mutation that can loop forever can't be run (a synchronous hang can't be timed out).

- `any-audit.py` (2026-12-03): sorts every `Any` in client-ts code into rough categories (aliases, params, locals, DOM/events, class `this`, copy-by-name, commented reuse...) and prints counts per category and file group; `--examples CATEGORY` lists the lines. Used by the plan's "Path to zero `Any`".
