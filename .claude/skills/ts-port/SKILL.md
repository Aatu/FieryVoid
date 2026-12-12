---
name: ts-port
description: How FieryVoid's TypeScript client (source/public/client-ts/) was built and how it works (it replaced the legacy client, retired 2026-12-10) - ported.json/publish.ts, the comparison tests against the legacy client, the conversion and typing tools, browser parity checks and the local test data. Use when working on the TS client: porting an upstream legacy change, refactoring, typing, writing or fixing a *.compare.test.ts, or checking the TS client against legacy.
---

# The TypeScript client: how it works and how it was built

This describes what was done and how. It sets one rule (code changes must be tested, under Types); everything else about how to work now is decided in each brief. History, batch by batch, is in `TYPESCRIPT_CLIENT_LOG.md` (grep it, don't read it whole).

## Retired legacy client (2026-12-10)
The legacy client is gone from the site: no `?client=` switch, no `ClientSelector`, no legacy or ts-mode bundles, no `UI.bundle.js` or THREE shim builds. melkorium makes all client changes in `client-ts/`, so there are no upstream legacy changes to port any more. `source/public/client/` keeps only what other pages load (create game, games list, profile), jQuery, `assetManager.js`, `lobbyStubs.js` and the sounds.
- The comparison tests load a frozen copy of the legacy client from `tests/client/legacy/` (`LEGACY_DIR` in `support/legacyWorld.ts`). Plan: turn them into recorded results (Vitest file snapshots) file by file, deleting a frozen file once no test loads it, and drop the legacy-shape and most React/markup comparisons. Write no new comparison tests.
- **Converting a comparison test to recordings** (pilot: `mathlib.compare.test.ts`, 2026-12-12). Helpers in `support/recorded.ts`: `expectRecorded(value, name)` (one value, a file `data/recorded/<name>.json`) and `expectRecordedForAll(name, inputs, tsFn, shown = 50)` (a sweep: the first `shown` outcomes written out, the rest as a count and a SHA-256). Both are async: `await` them, and make the test `async`. Names are `<file stem>.<part>`, unique in the file (a second sweep of the same thing gets `.2`). The steps:
  1. **Record, then verify.** Next to each legacy comparison, add the recording of the TS value BEFORE the comparison (a TS or legacy call may change shared inputs; the recording must see fresh ones), and keep the comparison after it, marked `// VERIFY`. Run `npx vitest run tests/client/<file> --update` (the flag AFTER the file: `-u <file>` takes the file as its value and updates the whole suite), then `CI=1 npx vitest run tests/client/<file>`. Both pass = every recording holds what legacy answered.
  2. **Strip.** Delete the `// VERIFY` lines, every legacy world, legacy-only setup and imports; inputs built with legacy code are built with the TS twin. Run `CI=1` again, and `yarn typecheck`.
  - Shape-only checks (key lists, `for...in` order, constructor identity) are dropped, or recorded when cheap. A raw-legacy run in a `fixes.*` test (showing the old bug) is dropped: the TS side's explicit expectations stay.
  - Keep a file's recordings small (aim under ~150 KB): fewer `shown` cases for big outcomes (call logs, fake-renderer logs), never fewer inputs.
  - Seeded scenarios (`describe.each(seeds)`): one test over every seed, one recording file for all seeds (`<stem>.seeds.json`), not one per seed. Write out as many whole seeds as fit (~100 KB of data); when one seed is too big, the seeds go in as digests and a `<stem>.firstSeed` recording writes out the first ~100 KB of seed 1's log (`expectRecordedForAll(name, log, (e) => e, n)`), so a change shows as a readable diff. Never digest only (`power.compare.test.ts` is the example).
  - Code that reads the clock or formats dates (`Date.now`, `toLocale*String`): run it under fake timers at a fixed time with UTC formatting, so the recording holds on any machine (`withFixedClock` in `savedOrders.compare.test.ts`).
  - A file that fails against legacy because of a deliberate TS-only feature: record it, and say in the commit which feature (commit) the recording differs from legacy by.
- `ported.json` is now only the TS load order per page (the old pages' script order); `publish.ts` runs the loaders in that order.
- The sections below describe the port as it was done; read "legacy is the reference" as history.

## Where things stood (2026-12-03)
- The whole legacy client (`source/public/client/`, game and lobby pages, React UI included) has a TypeScript twin in `source/public/client-ts/`, at the same paths with the same names. The port was 1:1 (bugs included) so that the comparison tests could prove sameness.
- The weapon/system classes are real ES classes (see "Classes" below).
- Types: about 520 `Any` left in code (count: `git grep -wo Any -- '*.ts' '*.tsx' ':!types/' ':!dist/' | wc -l` from `client-ts`, or `python3 scripts/ts-port/any-audit.py` for a categorised, code-only count). It started at 12,735.
- The legacy client is still the default. Play-testing the TS client in real games is the next step.

## Files
| File | What it holds |
|---|---|
| `TYPESCRIPT_CLIENT_LOG.md` | The survey of the old client, every batch and types session (what was special, tests, checks), the upstream sync log. |
| `TYPESCRIPT_CLIENT_REFACTOR.md` | Dubious legacy code found while porting and typing (likely bugs, dead code, refactor ideas), recorded rather than fixed in the port. |
| `TYPESCRIPT_CLIENT_TYPES.md` | Type oddities (mixed value types, sentinels, usage vs real JSON, casts), each with a matching `// TYPE-ODDITY:` comment in the code. |
| `scripts/ts-port/README.md` | The conversion, typing and mutation tools. |
| `tests/client/README.md` | The comparison tests and how mutation checks are used on them. |

## Architecture
- **The switch:** `source/server/lib/ClientSelector.php`, called by `game.php` and `gamelobby.php`. The TS client is the default (since 2026-12-03); `?client=legacy` switches to the legacy client on any server, a one-year `fv_client` cookie remembers the choice, and `?client=ts` switches back.
- **Page assembly in ts-mode:** the page loads `client-ts/dist/<page>.js` (a module script, so it runs before the deferred legacy scripts), then a "ts-mode" legacy bundle (`game.ts-mode.legacy.bundle.js`, `gamelobby.ts-mode.legacy.bundle.js`) built by `scripts/bundle-legacy.js` without the files listed in `client-ts/ported.json`. In ts-mode `UI.bundle.js` is skipped, because the TS entry carries the React UI. In `gamelobby.php?debug` the legacy scripts are listed one by one and skip ported files via the same list.
- **`ported.json` and `publish.ts`:** `ported.json` lists, per page and in the page's script order, the legacy files that have a TS version and the globals each defines. `publish.ts` puts those globals on `window`, repeating what loading the legacy file did (load-time side effects included), so code that still reaches for globals (PHP inline scripts, HTML attributes, other files) keeps working. `legacyGlobals.d.ts` declares globals that come from elsewhere.
- **Load order:** the TS entry runs before the legacy bundle, so ported code touches other globals only inside functions, never while loading. A file whose load-time work needs `THREE` (absent on the lobby) is a factory run by the game loader.
- **Build:** `vite.client-ts.config.mjs` (`yarn build:ts`), one entry per page (`client-ts/entry/game.ts`, `client-ts/entry/lobby.ts`), output in `client-ts/dist/` with hashed chunks. Built output is committed (deploys copy `source/` as is), as are the ts-mode legacy bundles. `yarn build` rebuilds everything; the normal legacy bundles must come out unchanged.
- **React UI:** each legacy `client/UI/reactJs/X.js` has a twin `client-ts/UI/reactJs/X.tsx` at the same path; the twin's existence is the switch (`scripts/vite-react.mjs`, checked by `reactSwap.test.ts`, which also fails when upstream adds a legacy React file with no twin). The tests' legacy side imports legacy React files as `legacyReact/<path>`.
- **`model/accessors.ts`:** pure helpers (`lastOf`, `itemAt`, `valueAt`, `countOf`, `getLastMove`...) used instead of `!` on index reads. They return exactly what the index read returned. They're the one kind of real `import` between client files.

## Classes
- Every weapon/system global is an ES class published on `window` as itself. They were converted by `scripts/ts-port/classify.py`.
- Methods stay enumerable in legacy order (`legacyPrototype`), because the lobby copies with `jQuery.extend` and code loops with `for...in`.
- Fields are `declare` only, with defaults assigned after `super`, because tsconfig is ES2022 with standard class fields: a declared field with an initializer would reset what the parent constructor copied from the server JSON. `tests/client/classFields.test.ts` checks this.
- Three globals stay constructor functions because a class would change something legacy code can see: `Ammo` (sets fields before its parent call), `EWPulseTorpedo` (no own `prototype.constructor`) and `CustomPhaseSweeper` (its function is named `CustomLtPhaseDisruptor`). They call `window.Weapon.init(this, json, ship)`.
- One known difference: an ES subclass inherits its parent's statics, so `for...in` over a subclass lists them too. No reader depends on it.
- Legacy `dualWeapon.js`/`duoWeapon.js` are commented out in game.php and not ported.

## Porting an upstream change
- `origin/master` is merged (not rebased: the branch is published) into `aava-new-client`. Legacy `client/` files never conflict because they're never edited on the branch. The legacy bundles are regenerated, and should come out identical to master's.
- `git log <last-sync>..origin/master -- source/public/client` lists what changed. The last sync is in the LOG's sync table.
- The comparison tests of the changed legacy files fail after the merge. Porting the change into the TS twin makes them pass again. A change that doesn't fail a test points at a test gap.
- The ported code has been typed to the same level as the code around it.

## How a legacy file was ported (for a new upstream file)
- **Tools** (`scripts/ts-port/README.md`):
  - flat class files: `flat.py`, `loadtime.py`, `flatdiff.py`, then `classify.py`;
  - IIFE files: `globals.py`, `convert.py`, `fix.py` (until "0 edits") and `normdiff.py`, which should show only the wrapper, types and commented deliberate changes;
  - `barelobby.py` finds bare reads of globals the lobby lacks (`weaponManager webglScene ew hexagon emStorm`).
- **Traps found the hard way:**
  - A `var` re-declared in a nested block is one variable in legacy but a new one as `let`; `shadows.py` finds it (batch 19).
  - A `var` read before its line through a hoisted inner function throws as `let`; `tdz.py` finds it (batch 35).
  - Closures over loop variables behave differently with `var` and `let`.
  - Bare reads of a global one page lacks, `instanceof` targets included, go through `legacyBareGlobal`.
- **Then:** add it to `ported.json` and `publish.ts`, write a comparison test (`tests/client/README.md`), and run typecheck, test and build.
- A system/weapon class file only needs adding to `classfiles.compare.test.ts` (`FILES`).

## Types
- The types were built from how the client uses the data, checked against real game JSON:
  - `scripts/ts-port/dump-gamedata.php | survey.mjs` gives the value types seen at each path;
  - `harvest.mjs` gives the properties read per variable name;
  - `draft-interface.mjs` and `apply-types.mjs` apply types by name, then the compiler errors are fixed.
- **Where the types live:**
  - data: `types/*.ts` (`geometry`, `ship`, `system`, `events`, the ajax reply types...);
  - classes: `model/ship.ts` (`Ship`, `ShipBlueprint`), `model/shipSystem.ts` (`ShipSystem`, `Weapon`, `Fighter`).
- **Behaviour-preserving rewrites** were made where they let a type be honest:
  - `for...in` became `for...of`, or `Object.values(map || {})` for PHP maps, which arrive as `[]` when empty. Holes and `splice` need care.
  - Index reads go through the accessors.
- **Annotation-only changes leave the dist JS byte-identical**, which is a cheap check that nothing changed.
- **Rule (user, 2026-12-03): code changes are allowed, but must be tested properly.** Any edit that changes the built JS (a guard rewritten for the types, a coercion added, a loop converted) needs:
  - a comparison test that runs the changed lines (check that one exists; write one if not);
  - the edge values the old code tolerated tried on both versions (`null`, `undefined`, `0`, `''`, a string where a number is typed, a missing index). Batch 66 rewrote `!choice` as `typeof choice !== 'object'`, which throws on `null`, and the suite passed;
  - a deliberate break of each changed spot, to see that a test catches it;
  - a browser parity run when no comparison test reaches the code.
  Report in the batch log which of these ran. A difference kept on purpose is logged, not left silent.
- **What the remaining `Any` are:** `any-audit.py` categorises them. They are mostly untyped parameters and locals, DOM/jQuery events, and a residue of legacy patterns: copying properties by name, `this` in object literals, and variables legacy reuses for different things.

## Checking the TS client against legacy
- **Commands:** `yarn typecheck`, `yarn test` and `yarn build`. Node is in `~/.local/node/bin`.
- **Known flake:** `reactFighterIcon` can time out in a full run and passes alone.
- **Browser parity:**
  - Start the Docker app (`docker compose up -d`, http://localhost; on macOS `docker` may be `/Applications/Docker.app/Contents/Resources/bin/docker`). Logins, test games and how to play turns from page JS: the local-games skill.
  - Open `game.php?gameid=<id>&client=ts`, run a JS battery that drives the code against the page's real objects and returns a JSON digest, keep it in localStorage, then repeat with `&client=legacy` and diff.
  - Expected differences: wall-clock timestamps, legacy bundle-renamed function names (`LineSprite2`), and errors naming a minified local.
- **Browser parity traps:**
  - The TS build is minified, so a battery chooses arguments by arity or a fixed list, never by parameter name.
  - `gamedata.ships` fills in the window load handler, so the battery waits for it.
  - A local game may be a spectator view, so the battery sets `gamedata.thisplayer`/`turn` and restores them.

## Local test data
- `tests/client/data/localGames.sql.gz` is the whole local `B5CGM`: melkorium's "DragTest" games, 205 of them, dumped 2026-12-01.
  - All passwords are `password`; lobby game 4551 is player1's.
  - These are dev test games and some are broken, so they're good for parity and type surveys, not as evidence of correct behaviour.
- Restore: `gzip -dc tests/client/data/localGames.sql.gz | docker compose exec -T mariadb mariadb -uroot -pfieryvoid B5CGM`.
- Re-dump: `docker compose exec -T mariadb mariadb-dump -uroot -pfieryvoid --single-transaction --skip-dump-date --skip-extended-insert B5CGM | gzip -9n > tests/client/data/localGames.sql.gz`.

## Working notes that helped
- Read big files in parts (`grep -n`, then ranges), and keep command output short.
- Briefs for helper agents worked best when they carried only the agent's own files, a test to copy the style from, and what to report, not the project's history.
