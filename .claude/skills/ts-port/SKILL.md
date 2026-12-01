---
name: ts-port
description: How to port the next batch of FieryVoid's legacy browser client (source/public/client/*.js) to TypeScript (source/public/client-ts/) on the aava-new-client branch, with legacy-vs-TS comparison tests, a mutation check and a browser check. Use when continuing the TypeScript client port or its types track (replacing `Any` with real types), porting a legacy client file, writing or fixing a *.compare.test.ts, or updating the port's plan, log or refactor list.
---

# Porting the legacy client to TypeScript

## What we are doing (in brief)
- The old client (`source/public/client/`, ~230 global-script JS files) is ported file by file to `source/public/client-ts/`, **same paths, same names, same behaviour, bugs included**. Redesign comes after the switch-over.
- With `?client=ts` (on any server; a cookie remembers it, `?client=legacy` switches back), a page loads the TS entry, which publishes the ported files' globals on `window`, then a "ts-mode" legacy bundle without those files. So every ported file is play-testable at once, next to unported legacy code.
- The legacy code is the reference: tests check that TS does **exactly** what legacy does, on data (never screenshots).
- The user started FieryVoid ~15 years ago. Upstream (melkorium, ~200 commits/month) keeps changing legacy files; their comparison tests then fail and the change gets ported.

## Files, and when to read them
| File | Read when |
|---|---|
| `TYPESCRIPT_CLIENT_PLAN.md` | Start of a session: decisions, architecture, status, the phase checklist, next candidates. |
| `TYPESCRIPT_CLIENT_LOG.md` | Only for a specific earlier batch (its files, or reusing its test approach). Grep for the batch, don't read it whole. |
| `TYPESCRIPT_CLIENT_REFACTOR.md` | Only to append dubious code found while porting. Don't read it otherwise. |
| `TYPESCRIPT_CLIENT_TYPES.md` | Only to append type findings (mixed value types, sentinels, usage vs real JSON, provisional types, casts) with a matching `// TYPE-ODDITY:` comment. Bugs and bad patterns go to the refactor list. Don't read it otherwise. |
| `scripts/ts-port/README.md` | Before using the conversion tools. |
| `tests/client/support/classFiles.ts` | Porting a system/weapon class file: add it to `classfiles.compare.test.ts` (`FILES`), no new test needed. |
| `tests/client/support/*.ts` | When writing a test: `legacyWorld` (sandbox, jQuery, seedrandom), `plain` (`toPlain`, `outcome`, `forInKeys`), `compare` (`expectSameForAll`, `generate`), `random` (seeded), `recorder` (proxy that logs every call), `fakeThree`, `recordingContext`, `phaseScenario` (the phase-strategy harness). |

## A batch, step by step
1. **Pick** from the plan's "Next candidates". Keep a batch to about **2,000–3,000 legacy lines**; split bigger families.
2. **Check it's portable now** (load-order rule): the TS entry runs before the whole legacy bundle, so a ported file may touch legacy globals only inside functions, never while loading, unless those globals are themselves ported and listed earlier. A file whose load-time work needs THREE (absent on the lobby) becomes a factory run by the game loader. Grep how other files use what it defines (`new`, `.call(this`, `instanceof`, `for...in`, prototype patching, reassignment).
3. **Convert** with `scripts/ts-port/` (flat class files: `flat.py`, `loadtime.py`, `flatdiff.py`, see its README; IIFEs: `globals.py`, `convert.py [--base X --base-param Y | --module 1]`, `fix.py` until "0 edits", `normdiff.py`. Then fix the remaining compiler errors **type-only**: `Any` on string-indexed literals, `!` on DOM lookups and array reads, `@ts-expect-error -- legacy passes an extra argument` for extra-argument calls. Never change behaviour; `normdiff.py` must show only the wrapper, types and commented deliberate changes. For class files, then run `barelobby.py` with the lobby-absent globals (`weaponManager webglScene ew hexagon emStorm`, plus any new one). Run `shadows.py` and `tdz.py` and look at every hit (`tdz.py`: a legacy `var` read before its line through a hoisted inner function - as `let` it throws; batch 35's three hangar-dialog bugs): a `var` re-declared in a nested block is one variable in legacy but a new one as `let` (batch 19's `doForcedPivot` bug; `normdiff.py` can't see it). Check closures over loop variables (`var` vs `let`), and bare reads of globals one page lacks (`legacyBareGlobal`, including `instanceof` targets).
4. **Shape rules:** keep a constructor FUNCTION while any unported legacy file calls it as `Name.call(this, …)`, or when it sets fields before calling its parent (key order / `create()` timing). Otherwise classes with `declare` fields, `legacyPrototype(Class, [legacy method order])` for enumerable methods, `inheritLegacyConstructor()` for `Object.create` subclasses. Keep loose `==`, `parseInt`, object literals and comments.
5. **Publish:** add the file and the globals it defines to `client-ts/ported.json` for every page that loads it, **in the page's script order**; add a loader in `publish.ts` that repeats what loading the legacy file did (globals, load-time side effects, anything defined after the IIFE). Declare still-legacy globals in `legacyGlobals.d.ts`, ported ones in `publish.ts`.
6. **Comparison tests** (`tests/client/<area>.compare.test.ts`), see below.
7. **Mutation check**, see below.
8. **Run** `yarn typecheck`, `yarn test`, `yarn build` (Node in `~/.local/node/bin`; the build rewrites `client-ts/dist/` and the ts-mode bundles, which are committed). The normal legacy bundles must not change.
9. **Browser check**, see below.
10. **Write it up:** one line in the plan's Phase 3 list (and status numbers, next candidates); a full entry in `TYPESCRIPT_CLIENT_LOG.md` (what was special, tests, mutation numbers, browser check); dubious legacy code appended to `TYPESCRIPT_CLIENT_REFACTOR.md` (record, never fix in the port).
11. **Commit** once the batch is done (typecheck, tests, build and browser check pass, write-up done): one commit per batch on `aava-new-client`, including the rebuilt `client-ts/dist/` and ts-mode bundles. No need to ask first (the user's standing OK, 2026-11-29). Before committing, make sure no subagent is still running and no mutation is left applied. Then push `aava-new-client`, also without asking (the user's standing OK, 2026-12-01).

## Comparison tests
- Legacy side: `createLegacyWorld(files, globals)` runs the real legacy files in a `vm` sandbox. TS side: `loadPortedFiles(files, window)` (or a fresh target object). Same seeded inputs into both; compare with `outcome()`/`toPlain()`, including thrown errors, `for...in` keys and function names.
- Collaborators that are still legacy: a **recorder** per world from the same `answers`, so the call logs compare entry by entry. Share the real jQuery and jsdom DOM; snapshot the DOM after each step.
- Mutating code: give each world its own copy of the same seeded fixture and compare the final state too.
- Initialise what the game always initialises (e.g. `coordinateConverter.init(1600, 900)`; without it every hex maps to (0,0)).
- **Guards** so a scenario can't go vacuous: enough log entries, key branches reached, both true and false answers, few throws. Check a guard against the baseline before trusting any mutation result.

## React components (Phase 4)
- Port `client/UI/reactJs/X.js` to `client-ts/UI/reactJs/X.tsx` (`.ts` without JSX), same path: the TS build swaps it in by path alone (`scripts/vite-react.mjs`); no ported.json entry. Still-legacy siblings are imported as `legacyReact/<path>` (add named exports to `legacyReact.d.ts` when needed); switch to the twin once that sibling is ported (`reactSwap.test.ts` checks).
- Types: class components get a props interface (`React.Component<Props, State>`) and `override render()`; styled components with transient props get `styled.div<Props>`. Type props from the real client types (`Settings`, `Ship`, `ShipSystem`...).
- Test with `tests/client/support/reactHarness.ts` (`expectSameComponent(Legacy, Ts, scenario)`; legacy imported as `legacyReact/<path>`): `setup(tools)` builds each world's own props and globals from the same seed; `tools.spy`/`tools.recorder` log the calls that leave the component; `outgoing` keeps actions (webglScene.customEvent, manager actions, props callbacks) and drops render-time queries. Never compare internal call logs. Example: `reactSettings.compare.test.ts`.

## Mutation check
- A mutation that can make legacy loop forever (cursor wrap, parent cycle) can't be run: a synchronous hang can't be timed out. If EVERY mutation misses, check the run with a deliberate throw first (batch 27).
- About **8–12 deliberate bugs per file**, aimed at boundaries, conditions and argument order. Apply one at a time, run **only that test file**, restore from a saved copy, and verify with `cmp`. A small script that takes a JSON list `[file, old, new, label]` and prints only CAUGHT/MISSED keeps the output short.
- A survivor is either **equivalent** (can't change behaviour; say why and mutate something observable) or a **scenario gap** (widen the inputs until it's caught). Record the numbers in the log.

## Browser check
- Docker app at http://localhost (`docker compose up -d`). Open `game.php?gameid=<id>&client=ts`, run a JS battery that drives the ported code against the page's real objects and returns a JSON digest, save it to localStorage, then repeat with `&client=legacy` and diff. Only wall-clock timestamps, legacy bundle-renamed function names (`LineSprite2`) and error messages naming a minified local (`e.toCube is not a function`) may differ.
- The TS build is minified (`function(e,t,n)`): never choose a battery's arguments by parameter name (`String(fn)`); use the arity (`fn.length`) or a fixed argument list per method name (batch 23's false difference).
- game.php fills `gamedata` in its window load handler, after the scripts run: a battery evaluated right after navigating can see `gamedata.ships` empty and compare two empty runs. Wait for it first (`for (...; !gamedata.ships.length; ...) await sleep(250)`). To run one battery on several pages, store its source once in localStorage and `eval` it on each.
- The local game may be a spectator view: set `gamedata.thisplayer`/`gamedata.turn` inside the battery (restore them after) so "my" units exist. Reload between runs.

## Types track (Phase 2): a session, step by step
Goal: replace `Any` with types built from what the client reads, checked against real data. Types are erased, but sessions may also make behaviour-PRESERVING code edits that let a type be honest (rule below), so the comparison tests are the guard: the suite must stay green, plus a spot-check that the edited code is exercised. No new comparison tests per type. Tools: `scripts/ts-port/README.md` 11-16. Existing types: `types/geometry.ts`, `types/ship.ts`, `types/system.ts`, `model/ship.ts` (`Ship`, `ShipBlueprint`), `model/shipSystem.ts` (`ShipSystem`, `Weapon`, `Fighter`).
1. **Count `Any`** before (code, excluding `types/`; and `types/*.ts` separately).
2. **Data:** `dump-gamedata.php | survey.mjs --out` (scratch file), then `survey.mjs FILE --root PATH` for the shape.
3. **Usage:** `harvest.mjs '<names>' --pages game,both --props-json F`. Look at odd property mixes: a same-named variable holding something else gets left out.
4. **Draft:** `draft-interface.mjs NAME props.json survey.json 'root[]' ...`; write the interface in `types/<area>.ts` (data) or next to its constructor (methods), with the session's escape hatch `[field: string]: Any; // SESSION ESCAPE HATCH: removed before commit`.
5. **Apply:** a `--rules` file built from the interface's own field list (every used property must be on the type, at least one distinctive), `harvest.mjs ... --suggest --rules R --json S`, `apply-types.mjs S`.
6. **Fix** what `yarn typecheck` reports, by the decision rules below; remove the escape hatch; fix again (usually fields the type's own methods use through `this`); `yarn test`, `yarn build`. If code lines changed beyond annotations/casts: a **spot-check** - break 3-5 of the edited spots on purpose (skip an entry, stop a loop early) with the mutation script and confirm a test fails each time; then a **browser parity run** (see Browser check) aimed at the edited code, first at what has no comparison test and the spots nothing caught. Kept per session by the user's decision (2026-12-01): it costs about 2-5% of a batch's tokens and is the only check on real data and the real page. Annotation-only sessions: dist JS should stay byte-identical (a cheap check).
7. **Write up:** the plan's Phase 2 progress line, a log entry, `TYPESCRIPT_CLIENT_TYPES.md` for oddities (with matching `// TYPE-ODDITY:` comments), both `Any` counts before/after. Commit and push (no need to ask).

Decision rules (types never change behaviour):
- **Behaviour-preserving edits are allowed (decided 2026-12-01)** where they let a type be honest instead of loose: e.g. `for (let i in xs) { let x = xs[i]; ... }` -> `for (const x of xs)` (arrays) or `for (const x of Object.values(map || {}))` (PHP maps; `|| {}` because for...in over null/undefined is a no-op, `Object.values` throws). Use **`for...of`, never `forEach`** (a `return`/`break`/`continue` in the body must keep its meaning). Only transforms whose equivalence you can state: watch holes (`delete xs[i]` leaves one: for...in skips it, for...of over the array yields undefined - use `Object.values`), the key used beyond indexing (`splice(i, 1)`, arithmetic on `i`), mutation during the loop, a `var` read after the loop. Prefer a script for the mechanical cases; do the odd ones by hand and list them in the log. Bug fixes and real behaviour changes still go to `TYPESCRIPT_CLIENT_REFACTOR.md`, not into the code.
- **Index reads without `!` (decided 2026-12-01, user):** `!` is an unchecked claim, so avoid it. Loops: `for...of`, or `for (const [i, x] of arr.entries())` when the index is needed. Recurring reads (`ship.movement[ship.movement.length - 1]`): a named helper in `model/accessors.ts` (pure functions, no `window`; the one kind of real `import` allowed before the switch-over - they have no collaborator to swap). Helpers must keep behaviour (no throw/log yet; they return what the index read returned); they state the assumption once. Apply the same pattern to similar structures (EW, fire orders, systems...). Later (refactor list): domain collection classes (`MovementList` with `last()`...) once legacy and live comparison tests are gone. Use `!` only for a genuine one-off, with a comment.
- Otherwise code lines change only by annotations and `as` casts. A `//` note added by script goes at the END of the line (after the `{` or `;`), never mid-line: mid-line it comments out the rest (happened in sessions 13 and 17).
- **Field types** come from the data: kinds as seen (`number | string` when both occur); a field either half always carries is required. A server object usually has two halves (the class blueprint and per-instance JSON, merged by the constructor): required if either half always has it; the per-instance JSON wins where both have it.
- **Constructor defaults:** a field the constructor sets when the server omits it (`if (this.x === undefined) this.x = []`) is required.
- **Read without a guard in its own branch** (flight-only, thruster-only, weapon-class-only fields read inside `if (ship.flight)` / by name / by class): required, with a comment saying where it exists. Same for a value that is null in some data but used in arithmetic or comparisons without a guard: type it without null and add `// TYPE-ODDITY:`.
- **Guarded reads** (`if (x.foo)`, `x.foo || default`): optional.
- **Fields owned by a later type:** `Any` with `// provisional: <which session>`.
- **Id-keyed PHP maps:** `Record<string, T>` (they arrive as `[]` when empty; indexed with string keys).
- **Subclass hooks:** optional methods; required if code calls them behind a check the compiler can't follow (an `instanceof` of a still-legacy global, a name check) and no "always defined" error follows.
- **Variables the rules got wrong:** a variable legacy reuses for different things (a for-in key that later holds an object), one assigned only inside a callback or loop (narrowing / definite assignment can't follow), or one that holds several kinds (any system, not only weapons): put `Any` back with a comment saying what it holds. A variable named for the narrower kind (`weapon`) that the rules gave the wider type (`ShipSystem`): the narrower type.
- **Shared code called from the lobby** gets the wider lobby type (`ShipBlueprint`); follow the compiler's chain of "not assignable" errors.
- **Legacy patterns the type system rejects** (dynamic copy-by-name `this[key] = json[key]`, `parseInt` on numbers, comparing a typed field to `false`): a type-level fix (`(this as Any)[key]`, a global overload in `legacyGlobals.d.ts`, `(x as Any) === false`) with a comment, never a code change.
- **Don't chase zero `Any`.** The class files' `this: Any` and `json: Any` stay until they become real classes after the switch-over (refactor list); dialog internals stay until touched.

## Local test data
- `tests/client/data/localGames.sql.gz` is the ts-port's test database: the whole local `B5CGM` (melkorium's "DragTest" games, 205 after dropping game 4318, which failed server-side: class `SpawnJumpPointEntrance` not found), dumped 2026-12-01. All users' passwords are `password`; lobby game 4551 is player1's. The games are dev test games, some broken: use them for legacy-vs-TS parity and type surveys, never as evidence of correct behaviour.
- Restore (replaces the local database): `gzip -dc tests/client/data/localGames.sql.gz | docker compose exec -T mariadb mariadb -uroot -pfieryvoid B5CGM`.
- Re-dump after deliberate changes (one INSERT per row, so dumps diff): `docker compose exec -T mariadb mariadb-dump -uroot -pfieryvoid --single-transaction --skip-dump-date --skip-extended-insert B5CGM | gzip -9n > tests/client/data/localGames.sql.gz`.
- On macOS `docker` may not be on PATH: `/Applications/Docker.app/Contents/Resources/bin/docker`.
- Types track survey of this data: `scripts/ts-port/README.md` 14 (`dump-gamedata.php` | `survey.mjs`).

## Subagents: brief, don't fork
- For a batch of several independent files, parallel test-writing can help, but use **fresh agents** (`general-purpose`), **not forks**: a fork copies this whole conversation into each agent. One agent per file or group; at most two or three.
- A brief carries only what that agent needs:
  - the goal in one line, and that this skill exists (it should read **this file**, not the plan, log or refactor list);
  - its legacy file and TS file paths, which collaborators to load for real and which to record, and an existing test to copy the style from;
  - the concurrency rules: run only its own test file, mutate only its own TS file and restore it, no edits to other source/tests/support files (new support files OK, reported), scratch files with unique names;
  - what to report: coverage in a few lines, guard numbers, mutation numbers, port bugs, legacy oddities for the refactor list. **No file dumps.**
- Don't put in a brief: the plan's history, other batches, the refactor list, or your own conclusions about what the code does (let it read the code).

## Keeping the context small
- Read big legacy files in the parts you need (`grep -n` first, then ranges), not whole.
- Keep command output short: `| tail`, `| head`, `grep` for failures; never print bundles or full logs.
- Don't re-read files you just edited; don't re-run the whole suite after every small change (run the one test file).
