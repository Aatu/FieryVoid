# TypeScript Client Plan

Port the FieryVoid browser client (the code loaded by `game.php` and `gamelobby.php`) to modern TypeScript. The old client keeps working the whole time, and a switch picks which client a page loads.

- **Branch:** `aava-new-client`
- **Started:** 2026-11-27
- **Status:** Phase 0 done. Swap plumbing done. 147 files ported (as of 2026-12-01), about 92% of the in-scope script files and about 93% of the lines (105k of the 113k lines; counted since batch 10 as the lines in the client scripts game.php and gamelobby.php load, vendored `client/lib` excluded; earlier figures were rougher). The big files are still ahead. The batch list is in section 5, Phase 3. Game-data fixtures (Phase 1) are waiting for test games from melkorium.

---

**Files.** This plan holds the decisions, the architecture and what is left. The rest is read only when needed:
- `TYPESCRIPT_CLIENT_LOG.md`: the survey of the old client (2026-11-27) and the full record of every finished batch (what was special, tests, mutation results, browser checks). "Batch N" in code comments refers to it.
- `TYPESCRIPT_CLIENT_REFACTOR.md`: dubious legacy code found while porting, to fix after the switch-over.
- `.claude/skills/ts-port/SKILL.md`: HOW a batch is ported (recipe, tools, tests, subagents).

---

## 1. Decisions

| Decision | Why |
|---|---|
| **Same repo, on a branch.** No separate `fieryvoid-client` repo. | The client is tightly tied to the PHP backend: `game.php` writes data straight into the page, and the endpoints are ad hoc. The backend will never be a clean API contract. |
| **New code in its own folder, `source/public/client-ts/`.** Old `source/public/client/` stays untouched. | Both clients can run side by side, and merging `master` never conflicts on old client files. |
| **Keep the old file and function layout 1:1 at first.** Port, don't redesign. | Upstream keeps changing the old client (mostly melkorium, about 200 commits a month). A change in `client/weaponManager.js` maps straight onto `client-ts/weaponManager.ts`. Redesign after the switch-over. |
| **Switch between old and new client per page.** | Play-test on real games with the old client one click away. |
| **Incremental: ported files replace their legacy versions inside the page, one at a time** (decided 2026-11-27). With the switch on, the page runs the TS versions of the ported files plus the legacy code for everything else. | Each ported piece can be played in real games as soon as it lands, instead of waiting for a nearly complete client. Problems show up small and early. |
| **Scope: `game.php` + `gamelobby.php`.** | The lobby shares about 51k lines of model code with the game, so splitting it out saved little. |
| **Out of scope for now:** the games list, ladder, game creation and recent games pages (`games.js`, `ladder.js`, `UI/createGame.js`, `recentGames.js`, about 4k lines). | Small, separate from game logic, easy to port at the end. |
| **Keep lobby/game branches in shared code** (e.g. `gamedata.gamephase == -1` checks, `gamelobby` references in `ships.js`, `systems.js`, `power.js`, `officers.js`). | Both sides run in the new client, and keeping them preserves the 1:1 layout. Clean up after the switch-over. |
| **Tests check data only. No Playwright or screenshot tests.** | Checking visuals is unreliable and slow, especially with cosmetic randomness. See section 4. |
| **Upgrade packages as we go, except `three`.** | `three` is pinned at `0.160.1` behind a custom shim and touches the whole renderer. Upgrade it as its own step after the renderer is ported. |

---

*(Section 2, the survey of the old client, is in `TYPESCRIPT_CLIENT_LOG.md`.)*

---

## 3. Architecture of the new client

```
source/public/client/        ← old client, untouched, still built by bundle-legacy.js
source/public/client-ts/     ← new client, same layout, built by Vite
    model/ship.ts
    model/systemFactory.ts
    model/weapon/laser.ts
    weaponManager.ts
    ...
```

- **The switch** (built in Phase 0): `source/server/lib/ClientSelector.php`, called at the top of `game.php` and `gamelobby.php`.
  - The player opts in with `?client=ts`, on any server. (Until 2026-12-01 a `tsClient` feature flag also had to be on, which only the local Docker config did; the user dropped it: the URL switch is enough.) A one-year `fv_client` cookie remembers it, and `?client=legacy` switches back.
  - With the switch on, the page adds `<script type="module" src="client-ts/dist/<page>.js">` before the legacy bundle. Module scripts run in document order with the deferred scripts, so the TS entry runs after `UI.bundle.js` and before the legacy code. One exception: in `gamelobby.php?debug` the legacy scripts are synchronous and run before it.
  - **Phase 0 state:** the TS entries only set `window.fvClientTs = {page, phase}`. The legacy bundle still loads and runs the page, so the game works the same with the switch on.
- **TS build** (`vite.client-ts.config.mjs`, `yarn build:ts`): ES modules, one entry per page (`client-ts/entry/game.ts`, `client-ts/entry/lobby.ts`). Output goes to `source/public/client-ts/dist/` (`game.js`, `lobby.js`, shared code in `chunks/<name>-<hash>.js`, plus source maps). Built output is committed like the other bundles, because deploys copy `source/` as-is. `AssetLoader::getAssetUrl` cache-busts the entry files, and chunk names are hashed.
- **Source layout:** TS sources live in `source/public/client-ts/` and mirror `source/public/client/` (e.g. `client/model/ship.js` becomes `client-ts/model/ship.ts`). `client-ts/entry/` and `client-ts/dist/` are the only extra folders.
- **Incremental swapping (how the switch-on page is put together):**
  - **Ported list:** one list of legacy paths that have a TS version (e.g. `client-ts/ported.json`, entries like `client/mathlib.js`). It's the single source of truth for both builds.
  - **Legacy side:** `bundle-legacy.js` builds extra bundle variants for the switch (e.g. `game.ts-mode.legacy.bundle.js`, `gamelobby.ts-mode.legacy.bundle.js`) that leave out every listed file. It already supports an `excluded` list. With the switch on, the pages load these variants instead of the full legacy bundles. The full bundles stay exactly as they are for everyone else.
  - **TS side:** the page entry imports the ported modules and publishes on `window` the same globals the legacy files defined (`window.mathlib = mathlib`, …), so unported legacy code keeps working unchanged. As more gets ported, fewer globals are needed, until only the ones PHP inline scripts and HTML attributes reach for are left. Audit `game.php` and `gamelobby.php` for inline JS that calls client globals.
  - **Load-order rule:** the TS entry runs before the legacy bundle. So a ported file may only use legacy globals **when its functions are called, never while it loads** (e.g. no `Object.create(Weapon.prototype)` at the top level of a TS file while `Weapon` is still legacy). Porting bottom-up (leaf files, then base classes, then subclasses and managers) keeps this true. A file that can't follow the rule waits until what it depends on is ported.
  - **`?debug` mode:** the pages list the legacy files one by one there. With the switch on, those lists must skip ported files too. Have PHP read the same ported list rather than keeping a second copy.
  - **Tests are unaffected:** comparison tests still run the full legacy bundle against the TS code. The swapped-in page is checked by play-testing.
- **System factory:** replace `window[name]` with an explicit registry, e.g. `registerSystem('LaserCannon', LaserCannon)`. Drop the 660 empty classes. An unknown `phpclass` falls back to the nearest parent class that has real behaviour. The fallback needs the class chain, from the server's JSON or a generated map; decide in Phase 3. During the incremental phase, the TS factory looks in its registry first, then falls back to `window[name]` for weapon classes that are still legacy.
  - ⚠️ This changes how new weapons get added upstream. Agree it with the other contributors.
- **Keep calculations separate from DOM and Three.js code** as files get ported, so they can be tested without a browser.

### Porting upstream changes
- Merge `master` into `aava-new-client` regularly.
- Old `client/` files never conflict, because we never edit them. Their diffs are the list of things to port.
- Track the last synced commit (section 6). `git log <last-sync>..master -- source/public/client` lists what's left to port.
- Backend changes need no porting, since there's only one backend.
- Consider merging into `master` early, with the switch off by default. The new folder is all new files, so upstream isn't affected, and it stops the branch drifting. Needs agreement from the other contributors.

---

## 4. Regression strategy: compare old and new on data

The old client is the reference. Tests don't decide what's "correct", only that **the new client does the same as the old one**.

| What | How it's compared |
|---|---|
| Gameplay logic: hit-chance previews, firing arcs, EW, thrust and movement costs, power, criticals display | Call the same functions in the old bundle and the new code with the same fixture, and compare outputs. Sweep every ship × weapon × target pair in the fixtures. |
| Orders sent to the server | Run scripted actions through both clients and compare the request bodies they would send. This is the real contract with the server. |
| Lobby: point costs, fleet validation, enhancement and ammo options | Same comparison, using lobby fixtures. |
| UI: tooltips, ship windows, system info | Compare the data a component displays (labels and values) or the DOM text React renders. Never pixels. |
| Renderer | Compare the data handed to Three.js (positions, facing, which icons and effects). Cosmetic randomness is left out. |

- **Fixtures:** extend `tests/replay/replayHarness.php` (or a sibling script) to export client game data JSON for each game × player × turn × phase from the Docker database. That gives thousands of realistic states.
  - Export through `Manager::getTacGamedataJSON(gameid, playerid, turn, phase, …)`, the same function `game.php` and `gamedata.php` use, so fixtures include the hiding of private information. The harness's `snapshot` check calls `stripForJson()` directly and skips that step. Also save `BlueprintCache::getStaticShipsJson()` per game.
  - Old client entry point: `gamedata.parseServerData()` (`client/gamedata.js`). Order payload: `ajaxInterface.construcGamedata()` (`client/ajaxInterface.js`), which can be called with no network.
  - Spot-check early that rebuilt past-turn states match what players saw. The rebuild method is proven for server checks, but not yet for client-facing fields.
  - Commit only a small chosen, anonymized, compressed set. Generate the full set locally.
- **Source of test games:** the local database starts empty (`db/emptyDatabase.sql`).
  - **Main source (pending):** melkorium's local test games, about 160 games on the current schema, which the replay harness was built on. The user is asking melkorium for a dump without user accounts.
  - **Fallback:** `db/` has 12 full live-server dumps from 2018 (`zero.sql`, `speedzero.sql`, `notloadingreplay.sql`, `stuckOnMovement.sql`, `performance.sql` and others, about 20–48 games each, probably overlapping). They have the old 18-table schema, and each runs `DROP TABLE`, so never load one straight into `B5CGM`. Load into a scratch database, copy the game tables into the current schema, and replace player names with anonymous ones. Some 2018 ship classes may no longer load.
- **Test runner:** Vitest with jsdom.
  - Load the old bundle into a simulated browser with its globals: jQuery, the `THREE` shim and `window.staticShips`.
  - Import the new TS code normally.
- **Seed** `mathlib`'s generator in tests, and stub `Math.random` wherever it matters.
- **Strict TypeScript** catches typos and `undefined` access.
- **Final check:** play-test with real players behind the switch.

---

## 5. Phases

### Phase 0: Branch and tooling
- [x] Done 2026-11-27: branch, Node/Yarn, TypeScript, Vitest + jsdom, the `client-ts` Vite build, and the switch in `game.php`/`gamelobby.php`. Details in the log.

### Phase 1: Test setup
- [ ] Export fixtures from recorded replays (client game data per player, turn and phase, plus lobby data).
- [x] File-level legacy loader: `tests/client/support/legacyWorld.ts` runs chosen legacy files in a Node `vm` sandbox, which is enough for leaf files. Helpers: `toPlain`/`outcome` (cross-realm comparison), seeded generators (`random.ts`), `expectSameForAll` (`compare.ts`), and a recording fake THREE/canvas (`fakeThree.ts`).
- [ ] Whole-bundle harness: load `game.legacy.bundle.js` and `gamelobby.legacy.bundle.js` (unminified, `FV_NO_MINIFY=1`) in jsdom with fixtures. Needed once ported code depends on game state.
- [ ] Write the first comparison test, e.g. hit chance (`weaponManager.calculateHitChange`) on old code only, to prove the harness works.

### Phase 2: Shared types
- [ ] Types for globals: `gamedata`, `shipManager`, `weaponManager`, `mathlib`, jQuery, `THREE`.
- [ ] Types for server JSON: game data, ship, ship system, weapon, fire order, EW, movement. **Decided 2026-11-30: built from FRONTEND USAGE, not from the server.** The client only depends on the fields it reads, and types are erased at compile time, so this keeps parity with the old client at no runtime risk. Method: declare the interface (e.g. `Ship`) deliberately empty; as each ported area swaps `Any` for it, the compiler reports every field the code reads; a script collects those names from the errors, so the interface grows exactly as far as the ported code needs (the compiler finds the fields, not AI). Field TYPES are the weak spot (usage only hints: `ship.iniative > x` looks like `number`, but it's `"N/A" | number`): write the honest union where the code shows it, mark guesses `// provisional`, and make fields the code guards (`if (ship.hasAttached && …)`) optional. Server-side typing is out of scope.
- [ ] **How to run it cheaply (decided 2026-12-01): scripts do the reading, the model fixes what's left.** Starting point: 109k TS lines in 172 files, 12,735 `Any` (most in `UI/confirm.ts` 701, `officers.ts` 603, `weaponManager.ts` 329, `movement.ts` 279, `PhaseStrategy.ts` 251). Can start after the lobby, as its own track next to the switch-over; types are erased, so it changes no behaviour and needs no comparison tests or mutation checks - the compiler is the test, and the existing suite only has to stay green.
  1. **Harvest usage by script** (TypeScript compiler API, `scripts/ts-port/`): every property read/written on variables named `ship`, `system`, `weapon`, `fireOrder`, `entry`, … across all files, with counts and locations. Output is a short candidate-interface summary; the model reviews that, not the 109k lines.
  2. **Survey real data by script:** walk the game JSON of the local DB games and record the value types seen at each field path. Where usage and data agree the type is solid; disagreements go on the oddity list.
  3. **Apply by script, fix by compiler:** swap `ship: Any` -> `ship: Ship` by parameter name, run `tsc`, and handle only the errors: a missing field, a union, or a `TYPE-ODDITY` note plus cast. Interfaces may start with an `[extra: string]: any` escape hatch to limit the error count, removed once the interface is complete.
  4. **Type by type, not file by file:** one type per session (leaf modules first - hexagon `Offset`/`Cube`, `HexagonMath`, `coordinateConverter`, `mathlib` - then `Ship`, `ShipSystem`/`Weapon`, fire orders, EW entries, movement entries, `gamedata`, then manager signatures). Track the per-file `Any` count; the long tail (e.g. dialog internals) can stay `Any` until touched.
  - **Refinements (decided 2026-12-01, before the first types session):** (a) the harvest groups usage by file and page, not only by variable name, and same-named things that differ get their own types from the start: lobby buy-dialog blueprints (`allShips` entries, `lship`, `listShip`) are a `ShipBlueprint`, not a game `Ship`; DOM elements and React props named `ship`/`system` are not swapped. (b) The `[extra: string]: any` escape hatch lives only inside the session that builds a type and is removed before its commit (with it, a misspelt field still compiles); fields still unclear are written out and marked `// provisional`. (c) The first session builds the harvest and survey scripts and trials the pipeline on hexagon `Offset`/`Cube` before `Ship`.
  - **Progress:** 2026-12-01, session 1: the scripts (`harvest.mjs`, `apply-types.mjs`, `dump-gamedata.php`, `survey.mjs`; `scripts/ts-port/README.md` 11-14) and the trial on hex/point variables: 34 `Any` -> `HexCoord` / `Point` / `Offset`, one compiler fix, dist JS unchanged. Details in the log. 2026-12-01, session 2: `Ship` (`types/ship.ts` `ShipData`, 134 fields; `model/ship.ts` `Ship extends ShipData`, index signature gone): 587 declarations typed `Ship` in game and shared files, `Any` 13,164 -> 12,583, dist JS unchanged. 2026-12-01, session 3: `ShipBlueprint` (model/ship.ts: `Ship` widened - `id` number|string, `iniative` number|string, `team` number|null - plus `LobbyShipFields`: 94 enhancement markers and lobby-set fields; every Ship is a ShipBlueprint): 30 lobby declarations, 10 shared parameters widened to ShipBlueprint, `Any` 12,583 -> 12,557. 2026-12-01, session 4: `ShipSystem`, `Weapon`, `Fighter` (one craft) (`types/system.ts` data and method interfaces; model/shipSystem.ts; constructors typed, so `instanceof window.Weapon` narrows): 193 declarations typed by script plus 16 weapon-named retypes, `Any` in code 12,506 -> 12,333, in type declarations 51 -> 319 (mostly the loose method signatures `(...args: Any[]): Any`, for the manager-signature step). The `Any` count is reported as code / declarations from here on. Next: `ShipSystem`/`Weapon` (which also takes over `Ship.systems`). Fighter flights are Ships (`flight: true`, decided by the game's model): a flight's `systems` are its fighter CRAFT, each a system with its own `systems`, so `Ship.systems` is ships' systems or a flight's craft, and a craft held in a variable named `ship` (baseSystems.ts) belongs to the `ShipSystem` session's fighter type, not to `Ship`. 2026-12-01, session 5: the six small entry types in `types/entries.ts` (`FireOrder`, `EWEntry`, `MovementEntry`, `DamageEntry`, `CriticalEntry`, `PowerEntry`), swapped into `ShipData.EW` and `ShipSystemData.fireOrders`/`damage`/`criticals`/`power`; 54 declarations typed (FireOrder 37, MovementEntry 6, DamageEntry 5, CriticalEntry 5, EWEntry 1, PowerEntry 0 - no distinctive property), 24 `ship.EW[i]` reads got a type-only `!`; `ShipData.movement` stays `Any` (for...in with string keys: ~350 "possibly undefined" errors). `Any` in code 12,333 -> 12,282, in type declarations 319 -> 323. Details in the log. 2026-12-01, session 6: `GameData` (`types/gamedata.ts`; `window.gamedata`, game and lobby object in one type, server fields from the survey, `ships` a `LooseList<Ship>` whose index reads stay loose): 3,509 `gamedata.X` reads now checked, 45 declarations typed, `Any` in code 12,282 -> 12,238, in type declarations 323 -> 346. 2026-12-01, session 7: `Slot` (the server's PlayerSlot, game and lobby alike) and `LobbyGameData` split from `GameData` (lobby-only files see it through a module-level `declare const window: LobbyWindow`; `Window.gamedata` is the game type plus the lobby's members as optional); `gamedata.slots` stays an `Any` map (for...in index reads), `Any` unchanged at 12,238 / 346. 2026-12-01, session 8: `gamedata.slots` typed `PhpMap<Slot>` under the new behaviour-preserving-edits rule (30 for...in loops -> for...of over `Object.values`; the tests caught one non-equivalent rewrite, reverted); `Any` 12,242 / 345. 2026-12-01, session 9: `gamedata.ships` as `Ship[]` / `ShipBlueprint[]` (`ShipList` retired) and ship `EW` loops: ~150 loops to for...of (new `forin.py`), tests caught two tolerance differences (missing `EW` / `ships`: `|| []` kept) and one weak fixture; browser parity identical on games 4367, 4255 and lobby 4551; `Any` 12,245 / 345. 2026-12-01, session 10: `ShipData.movement` as `MovementEntry[]` with the helper pattern (`model/accessors.ts`: getLastMove, getThrust, ...; 6 `!` in the batch instead of ~80); tests caught four tolerance/key differences, all fixed; browser parity identical (23k calls on games 4367, 4255); `Any` 12,248 / 343. 2026-12-01, session 11: `ShipData.systems` as `ShipSystem[] | PhpMap<ShipSystem>`: ~260 loops to `valuesOf` (keeps `any` for untyped holders), helpers getSystemArray/getSystemAt/items/getFighters, class-specific fields from the data; tests green first time; browser parity identical (110k calls on games 4255, 4367); `Any` 12,253 / 352. 2026-12-01, session 12: entry lists (fireOrders/criticals/power/damage) by the helper pattern, earlier `!`s on them retired (`]!` 249 -> 228), list helpers now follow counted-loop semantics exactly on non-arrays (a test caught it); browser parity identical (160k calls on games 3671, 4255; the Vorlon fire-order loop with synthetic orders on 4367). 2026-12-01, session 13: the remaining `ship` parameters (1,551 typed: passed-on ones take the type their callees already have; 501 converter `?` dropped; 12 shared functions widened to ShipBlueprint for the lobby); `Any` in code 12,253 -> 10,731. Next: the same for `shooter`/`target`/`system`/`weapon` parameters, then the manager return types; the port's remaining ~228 `!` in geometry and table code are a separate sweep. 2026-12-01, session 14: `system`/`weapon` parameters and variables (240 typed by a rules file built from the interfaces' own field lists plus `harvest.mjs --pass-on` for pass-on-only ones; weapon-named ones narrowed to `Weapon`, ones holding any system kind kept wide or `Any`); 30 code edits (counted loops over entry lists -> `items()` / `entriesNewestFirst`, a new `itemAt` for for...in-with-splice reads, client-built fire orders `as FireOrder`, `FireOrder.id` now `number | string`); spot-check 9/9 caught; browser parity identical (2,604 results on game 4255); `Any` in code 10,731 -> 10,499. Next: `shooter`/`target` parameters (302), then the manager return types. 2026-12-01, session 15: `shooter`/`target` (246 typed `Ship`, 2 `HexCoord` reverted to `Any`; the same rules-file + `--pass-on` method with a Ship rule from `ShipData` + `Ship`'s own fields; DOM/event/position `target`s and LaserEffect's ShipIcon/point left `Any`); 27 compiler errors, one loop edit (plasma.ts -> `items()`), spot-check caught, browser parity identical (game 4455's Hyperplasma Cutters, 41 results); `Any` in code 10,499 -> 10,258. Next: the manager return types. 2026-12-01, session 16: manager return types, first pass. Most `any` returns come from an inference CYCLE (a method calling `window.shipManager.X`, whose type is the factory's own return type), not from `Any` in the body, so an explicit return annotation breaks it and the compiler checks it against the body. 57 methods annotated in ships, systems, criticals, power, ew, gamedata, movement and weaponManager (new `IncomingBallistic` for getAllBallisticsAgainst); 10 compiler errors, one loop edit (ballistics menu -> `items()`), spot-check caught, browser parity identical (game 4451's ballistics menu). Methods returning `any` 426 -> 372 (new metric, from emitted declarations); `Any` unchanged at 10,258 / 357. Next: the rest of the managers' `any` returns (officers 148, movement 16, weaponManager 12, confirm, battleDamage), then gamedata/ew remaining. 2026-12-01, session 17: officers.ts' `this: Any` dropped from its 284 methods (the object literal types `this` itself), which types its internal calls: 73 errors, mostly shared officer/systemEnhancements helpers widened to `ShipBlueprint` (the lobby calls them) and session 14's officer predicates (`isLaserWeapon`, `gunCount`, ...) widened back to `ShipSystem` (they test any system), both by chain-following script; two methods keep `this: Any` (circular inference); four counted loops -> `items()`; C&C fields officers sets (`warLeaderOrder`, `warLeaderPick`, `luckyOrder`) on ShipSystemData. Spot-check caught (after re-aiming two equivalent mutations), browser parity identical (game 4524, 1,631 results). `Any` in code 10,258 -> 9,983; methods returning `any` 372 -> 317. 2026-12-01, session 18: the same for systemEnhancements.ts (29 methods) and fighterMissions.ts (23): 18 errors (8 shared helpers widened to `ShipBlueprint`, 2 sync helpers to `ShipSystem` by the new `scripts/ts-port/widen.py`; the `sysEnhBase` stash read by key cast; one loop -> `items()`); spot-check caught, browser parity identical (game 4524); `Any` 9,983 -> 9,940, `any` returns 317 -> 305. 2026-12-01, session 19: the pre-battle damage payload (`types/preBattleDamage.ts`: `PreBattleDamage` buckets of `PreBattleEntry` {d,k,c,p}, `CritCatalogue`, `CritMeta`; checked against the local saved fleets) types `ShipData.preBattleDamage` and three sibling fields; battleDamage's 26 `any` returns annotated, 34 lobby-reached `ship` parameters widened to `ShipBlueprint`; two code lines changed (critLimit's undefined guard, get()'s local payload), spot-check 5/5 caught, browser parity identical (lobby 4551, 537 results); `Any` 9,940 -> 9,932 (declarations 359 -> 355), `any` returns 305 -> 278. 2026-12-01, session 20: callback parameters (`function (x: Any)` / `(x: Any) =>` as call arguments) lose `: Any` where TypeScript infers a real type, by `scripts/ts-port/untype-callbacks.mjs` (README 21: drop all, same-line probes for `any`/`unknown`, tsc, put back per callback, repeat): 138 of 990 removed; 623 kept on untyped receivers (TS7006), 204 on receivers of `any` elements, 25 where the inferred type exposes a real check. Dist JS byte-identical. `Any` 9,932 -> 9,794 (declarations 355). The sweep only follows typed receivers: typing the common ones (officers' row lists, `carrier`/`flight`/`ftr` variables, hangar data, `shipIconContainer.getArray()`) and rerunning the script is the cheap way to the rest. Next: those receivers; officers' remaining 93 `any` returns, movement 16, weaponManager 12; UI/confirm's 78 `this: Any` wait until it is touched. 2026-12-01, session 21: a sweep over every name with the existing types by `scripts/ts-port/match-types.mjs` (README 22: a declaration whose used properties fit exactly one type family's own member list), plus pass-on names; 246 applied, 27 put back by the compiler's errors, four accessor swaps (`getSystemArray`/`getSystemAt`/`getThrust`); the callback rerun removed none (its receivers are still untyped). `Any` 9,794 -> 9,575 (declarations 355). Next: the receivers (hangar data `hangarUsage`/`pendingDockOrders`, officers' row lists, `ftr.systems`, `shipIconContainer.getArray()`) need their own small types, which is what would let the callback script move again; `entry` (97) and `e` (288) are mostly officer rows and DOM events, not data entries. 2026-12-01, session 22: the arrays callbacks run over. `untype-callbacks.mjs --report` now names each blocked callback's receiver and where its root is declared (README 21); ranked, the top groups got small types: `OfficerEntry` (`ship.officers`, officers.listFor/placedEntries), `SystemEnhancementRow` (a labelled tuple), the hangar records (`HangarUsageEntry`, `HangarOccupancy`, `DockedShipRecord`, `PendingFlightOrder`, `PendingLcvDockOrder`), `ShipIconContainer.getArray(): ShipIcon[]` plus the `shipIconContainer` fields, and `carrier`/`flight` parameters (fire menu, confirm's hangar dialogs, lobbyEnhancements' fighter enhancements) as Ship/ShipBlueprint with accessor swaps. 170 callbacks lost `: Any` (script 157, by hand 13). Code edits: 9 counted loops -> for...of in officers, 3 in systemEnhancements, firstOf/itemAt/getFighters/getSystemArray swaps; spot-check 10/11 caught, browser parity on 4504 (officer data injected) and 4350 identical. `Any` 9,575 -> 9,358 (declarations 355 -> 348). Next: the remaining receivers are mostly `this.REGISTRY` and other officers tables (an `OfficerDef` type for the registry), the dialogs' own row objects (`rows` in officers' buy dialog: `{enhID, count}`), `incomingFire` (fire orders with a client-added `damagesCaused`: an extended FireOrder from weaponManager's getAll*ForDisplayingAgainst), `getFighters(...).map(f => f.systems)` (craft weapons, a union), lobby `window.ajaxInterface` / `confirm` calls (untyped legacy globals), jQuery events (stay `any`). 2026-12-01, session 23: officers' tables and the fire display records. `types/officers.ts` gains `OfficerDef` (officers.REGISTRY, written from the literal: 46 entries, 24 keys; `satisfies OfficerDef[]` so a misspelt key fails), `OfficerStats`, `OfficerAbilityItem` (WARLEADER_MENU, LUCKY_ABILITIES), `AnalystScanText` and `ShipLevelRow` (`{id, count, price, step}`: officers.shipRows and confirm.dialogRows, taken by 8 officer price helpers); the other 24 officers tables (most `as Any`) -> `string[]` / `number[]` / `Record<string, ...>` (session 17's two `as Any` reads retired). `types/entries.ts` gains `IncomingFire` / `DisplayedDamage` / `DisplayedIntercept`: weaponManager's getAll(Pre)FireOrdersForDisplayingAgainst return a record WRAPPING the fire order (not an extended FireOrder), now typed through AllWeaponFireAgainstShipAnimation. New accessor `valueAt` (a table or map value by key). Callback script reruns: 29 + 10 removed. Code edits: 6 counted loops -> for...of, valueAt/firstOf swaps; spot-check 10/12 caught (turnCostLevelUp has no comparison test), browser parity on 4524 (officers injected per viewer) identical. `Any` 9,358 -> 9,263 (declarations 348). Next: officers' `this: Any` holdouts (quartermasterRefit, abilitiesText) block the QM tables' callbacks; the buy dialog's `{enhID, count, officer}` menu rows (decorateMenuRows, one file); `getFighters(...).map(f => f.systems)`; lobby `window.ajaxInterface` / `confirm` (untyped legacy globals); remaining kept callbacks are mostly `window.*` legacy receivers (90) and `this` in class files (44). 2026-12-01, session 24: the converter's needless `?` on parameters: new `required-params.mjs` (README 23) drops the `?` from a leading run of optional parameters unless the body guards one (a sign callers omit it), with tsc's "Expected N arguments" errors putting back what TS callers omit: 1,443 `?` removed (34 put back, 681 kept for a guard); then the name sweep on the newly eligible declarations (35 typed after review) and the callback script (1). Annotation-only, dist JS byte-identical. `Any` 9,263 -> 9,229 (declarations 348). Next: most of the 1,443 now-required parameters are still `Any` because nothing names or fits them - type them by their callers (a script reading the argument types the compiler sees at each TS call site, e.g. by a temporary `never` probe per parameter); `apply-types.mjs` drops `?`, so the 628 guarded optional parameters need a keep-`?` mode before match-types can type them as `x?: T`; `slot` parameters -> `Slot`, `{x, y}` parameters -> `Point`. 2026-12-01, session 25: parameters typed from their TS callers by `scripts/ts-port/caller-types.mjs` (README 24: tsc probes in layers - a unique branded type per parameter reads the argument types, `never` catches `any` arguments; one parameter per function name per run, as tsc reports only the first bad argument): 515 + 96 suggestions, 528 kept after review and the new `revert-on-errors.mjs` (README 25) put back what the compiler rejected (mostly bodies reading fields the types lack); `slot` -> `Slot`, `{x, y}` -> `Point` (15), `apply-types.mjs --keep-optional` for guarded `x?: T` (11); callback rerun 11. Two counted loops read their element by `itemAt` (a `for...of` version changed the error on undefined input; the tests caught it); spot-check 4/4, browser parity identical (game 4524). `Any` 9,229 -> 8,666 (declarations 348). Next: the fields the reverts showed missing from the types (`ShipSystem.isDestroyed` / `variable` / `bombHangarIndex`, `Ship.profileCoating` / `profileCoatingMod` / `unmodifiedIniative`, `MovementEntry.oldFacings`, `GameRules.terrainDrift`, a FireOrder record with `fireOrder`), from the survey data, then rerun caller-types; the 952 parameters with an `any` caller are mostly fed by `window.*` receivers and untyped locals, so typing the busiest of those (gamedata.getShip's id: 83 `any` callers) moves the most; 2,021 have no typed caller at all (event handlers, legacy-only callers).
  - Rules: types never change behaviour. **Changed 2026-12-01 (user):** behaviour-preserving code edits that let a type be honest are allowed (e.g. for...in over `gamedata.slots` -> for...of over `Object.values`); dist JS is no longer required to stay byte-identical, the comparison tests are the guard, plus a spot-check per session that the edited code is exercised (details in the ts-port skill). Before that: `import type` only, real imports wait for the switch-over (the comparison tests swap collaborators through `window`); keep annotations on parameters and in interface files rather than rewriting lines upstream edits, so merge-based syncs stay easy. The old client's usage is the reference even where it is illogical: mark such values in code with a greppable `// TYPE-ODDITY: …` and list them in `TYPESCRIPT_CLIENT_TYPES.md` for later review (type findings there; possible bugs, bad patterns and illogical code stay in `TYPESCRIPT_CLIENT_REFACTOR.md`).
  - **Helper functions instead of `!` (decided 2026-12-01, user):** index reads that legacy does without a guard get named helpers in `model/accessors.ts` (e.g. `getLastMove(ship)` for `ship.movement[ship.movement.length - 1]`) rather than a `!` at each read; loops use `for...of` / `.entries()`. The helpers are pure functions (no `window`), the one kind of real `import` allowed before the switch-over, and keep behaviour exactly (return what the index read returned). Same pattern for other structures. Collection classes with such methods come after the switch-over (refactor list).
  - Browser parity runs: every batch, and every types session that changes code (kept by the user 2026-12-01; ~2-5% of a batch's tokens).
  - Rough cost: 1-3M tokens for solid core types, against roughly 20M+ for the port so far (whose cost was mostly proving sameness).

### Phase 3: Gameplay logic
Finished batches (details in `TYPESCRIPT_CLIENT_LOG.md`):
- [x] Incremental-swap plumbing (2026-11-27): `ported.json`, the ts-mode legacy bundles, `ClientSelector`, `publish.ts`, `ported.test.ts`.
- [x] Batch 1 (2026-11-27): geometry leaf files (`mathlib`, `hexagon.Offset`/`Cube`, `HexagonMath`, `coordinateConverter`).
- [x] Batch 2 (2026-11-27): `graphics`, `AbstractCanvas`, `Settings`, `gameOptions`, `uiEventRelay`.
- [x] Batch 3 (2026-11-27): the 12 sprites in `renderer/sprite/`.
- [x] Batch 4 (2026-11-28): `HexRegion`, `HexagonTexture`, `StarField`, `SimultaneousMovementRule`, `damage`, `player`, `UI/gameInfo`.
- [x] Batch 5 (2026-11-28): `Animation` and the particle system.
- [x] Batch 6 (2026-11-28): the ten effects in `animation/effects/`.
- [x] Batch 7 (2026-11-28): seven replay animations (`ShipMovementAnimation` … `HexTargetedWeaponFireAnimation`).
- [x] Batch 8 (2026-11-29): `AllWeaponFireAgainstShipAnimation`.
- [x] Batch 9 (2026-11-29): `DeploymentIcon`, `ShipIconContainer`, `EWIconContainer`.
- [x] Batch 10 (2026-11-29): `ShipIcon`, `FlightIcon`.
- [x] Batch 11 (2026-11-29): `BallisticIconContainer`.
- [x] Batch 12 (2026-11-29): `AnimationStrategy`, `IdleAnimationStrategy`, `ReplayAnimationStrategy`.
- [x] Batch 13 (2026-11-29): `PhaseStrategy` and the Waiting, Initial, Movement, PreFiring, Fire and Replay strategies.
- [x] Batch 14 (2026-11-29): the deployment family (`hangarShared`, `DeploymentPhaseStrategy`, `MineDeployment`, `AutoDeploy`, `ReinforcementEntry`, `DeploymentDock`).
- [x] Batch 15 (2026-11-29): the renderer core (`webglScene`, `PhaseDirector`, `webglHexGridRenderer`, `canvasHexGridRenderer`, `webglScrolling`, `webglZooming`, `Animation.js`, `shipWindowManager`).
- [x] Batch 16 (2026-11-29): `ships.js` (`window.shipManager`, game and lobby).
- [x] Batch 17 (2026-11-29): `criticals.js`, `systems.js` (`shipManager.criticals`/`.systems`, game and lobby).
- [x] Batch 18 (2026-11-29): `power.js` (`shipManager.power`, game and lobby).
- [x] Batch 19 (2026-11-29): `movement.js` (`shipManager.movement`, game and lobby). Tests found three port bugs, one real (`var` re-declared in a block, see `shadows.py`).
- [x] Batch 20 (2026-11-29): the model core (`model/ship.js`, `shipSystem.js`, `systemFactory.js`, game and lobby) and `model/EdfNetLinks.js` (game). Constructor functions, since every legacy system and weapon class subclasses them.
- [x] Batch 21 (2026-11-29): the first class files: `model/system/defensive.js` and `weapon/` `ammo`, `ammoWeapons`, `laser`, `matter`, `plasma`, `antimatter`, `ion` (135 classes, game and lobby). New `flat.py`/`loadtime.py`/`flatdiff.py` and the reusable `support/classFiles.ts` harness.
- [x] Batch 22 (2026-11-29): `model/weapon/particle.js` (43 classes, game and lobby). Harness widened (split arcs, parent ids, several fire orders, boosts, stray `weapon`/`ship` globals).
- [x] Batch 23 (2026-11-29): `weapon/` `pulse`, `electromagnetic`, `aoe`, `molecular`, `gravitic` (82 classes, game and lobby). Harness: ported base files load as TS, timers fire after each call, dialogs answer, more server fields.
- [x] Batch 24 (2026-11-29): `weapon/` `supportWeapons`, `torpedo`, `missile`, `customs`, `customSW`, `customDevelopment`, `customBSG`, `customCW` (game and lobby). Also: lobby-absent globals (`weaponManager`, `webglScene`, `ew`, `hexagon`, `emStorm`) now read through `legacyBareGlobal` in every ported class file (new `barelobby.py`).
- [x] Batch 25 (2026-11-29): `weapon/customNexus.js`, `weapon/customEscalation.js` (212 classes, game and lobby).
- [x] Batch 26 (2026-11-29): `weapon/special.js` (57 globals, game and lobby). Tests found one port bug (a re-declared `var` as `let`, like batch 19).
- [x] Batch 27 (2026-11-29): `model/system/baseSystems.js` (5.9k lines, 72 globals, game and lobby), plus two targeted test files written by briefed agents. `shadows.py` caught one more re-declared-`var` port bug.
- [x] Batch 28 (2026-11-29): `weapon/customTrek.js` (46 classes, game and lobby): the last class file.
- [x] Batch 29 (2026-11-29): `ew.js`, `declarations.js`, `fighterMissions.js` (game page): the first plain-object game managers.
- [x] Batch 30 (2026-11-29): `mineSweep.js` (game), `battleDamage.js` and `systemEnhancements.js` (game and lobby).
- [x] Batch 31 (2026-11-29): `combatLog.js` and `savedOrders.js` (game), each with its jQuery ready handlers.
- [x] Batch 32 (2026-11-29): `gamedata.js` (game), the page's game state object.
- [x] Batch 33 (2026-11-29): `officers.js` (game and lobby), 333 methods.
- [x] Batch 34 (2026-11-30): `weaponManager.js` (game), 180 methods plus the two hit-chance tooltip helpers.
- [x] Batch 35 (2026-11-30): `UI/confirm.js` (game and lobby), 137 dialog methods; found the hoisted-`var` (TDZ) bug class, new `tdz.py`.
- [x] Batch 36 (2026-11-30): `nebula.js` and `emStorm.js` (game), the client halves of the two terrain rules.
- [x] Batch 37 (2026-11-30): `ajaxInterface.js` (game and lobby), the AJAX layer: requests, payload building, polling.
- [x] Batch 38 (2026-11-30): `UI/shipMovement.js`, `ShipMovementCallbacks.js`, `moveLock.js` (game), the movement icons, their callbacks and movement locks.
- [x] Batch 39 (2026-11-30): `UI/fleetList.js` (game and lobby), the INFO tab's fleet list.
- [x] Batch 40 (2026-11-30): `UI/SelectFromShips.js`, `UI/vortexFacing.js`, `UI/gateSignal.js` (game), the hex stack picker and the vortex-facing and gate-signal controls.
- [x] Batch 41 (2026-11-30): `UI/ShipTooltip.js`, `UI/shipTooltipMenu.js`, `UI/shipTooltipMovementMenu.js` (game), the ship card and its base menu.
- [x] Batch 42 (2026-11-30): `UI/infowindow.js` (game), the phase / fire banner. (`model/weapon/dualWeapon.js` and `duoWeapon.js` are fully commented out and their script tags too: nothing to port, not counted as left.)
- [x] Batch 43 (2026-11-30): `UI/shipTooltipInitialOrdersMenu.js`, `UI/shipTooltipFireMenu.js` (with its 35 hangar/dock helper globals) and `UI/ShipTooltipBallisticsMenu.js` (game): the last ship-tooltip menus.
- [x] Batch 44 (2026-11-30): the five officer pickers (`UI/fighterMissionPicker.js`, `analystPicker.js`, `electricianPicker.js`, `luckyPicker.js`, `warLeaderPicker.js`), `UI/replayUI.js`, `UI/botPanel.js`, `UI/moveTooltip.js`, `windowevents.js` (game).
- [x] Batch 45 (2026-11-30): `UI/docViewer.js`, `UI/scenarioCard.js`, `savedFleets.js` (game and lobby).
- [x] Batch 46 (2026-11-30): `lobbyEnhancements.js`, `buyHelp.js`, `UI/mapPreview.js` (lobby).
- [x] Batch 47 (2026-12-01): `gamelobby.js` (7.3k lines, lobby), in one port with three range-split comparison tests; the first lobby browser check.

- Skipped on purpose:
  - `client/helper.js` is dead: every `<script>` tag for it is commented out.
  - `client/lib/seedRandom.js` is vendored third-party code (David Bau's seedrandom 2.2) that patches `Math.seedrandom`. Leave it legacy, or later replace it with the npm package after checking the random sequences match (they drive animations).
- The `shipManager` namespaces are all ported (batches 16-19). `nebula.js` and `emStorm.js` were ported in batch 36.
- [ ] Next candidates (2026-12-01, after batch 47): the Phase 3 script list is done: what is left unported in `client/` is the React UI (`UI/reactJs/`, Phase 4) and `UI/createGame.js` / `ladder.js` (pages outside the game/lobby scope). Next by the plan: the types track (`TYPESCRIPT_CLIENT_TYPES.md`, one type per session, harvested from client usage), then Phase 4. Lobby browser checks: log in to the local site as player1 (test password) and use lobby game 4551. Testing balance (agreed 2026-11-29): one seeded comparison test per file, about 5 mutations aimed at the hand edits for mechanical ports, full mutation checks only where the port restructures code; class-specific logic the generic harness can't reach gets a targeted test (batch 27).
- [ ] `model/`: base systems (`ship`, `shipSystem`, `systemFactory`, `EdfNetLinks` done in batch 20).
- [ ] `systemFactory` registry and dropping the empty classes. Port the about 190 classes with real behaviour.
- [ ] Managers: `ships`, `systems`, `power`, `ew`, `movement`, `weaponManager`, `criticals`, `damage`, `officers` …
- [x] Lobby logic: `gamelobby`, `buyHelp`, `lobbyEnhancements`, `savedFleets` (batches 45-47).
- [ ] Each file is guarded by comparison tests before the next one starts.

### Phase 4: UI and renderer
- [ ] React to `.tsx`. Remove the `fv:jsx-in-js` Vite plugin once no JSX lives in `.js` files.
- [ ] jQuery UI files in `UI/`.
- [ ] `renderer/` (Three.js), comparing the data handed to the scene.
- [ ] Then upgrade `three` as its own step.

### Phase 5: Switch-over
- [ ] Play-test behind the switch with real players.
- [ ] Make the TS client the default, keeping the old one as a fallback.
- [ ] Before deleting the old client, freeze the comparison tests (decided 2026-11-29). They compare LIVE legacy and TS runs and record nothing, so without legacy they have no reference. Run each one a last time and commit legacy's outputs per seed (results, thrown errors, call logs, state; a digest per seed plus a way to regenerate the details keeps the files small), then switch the tests to compare TS against those recordings. The seeded generators, stubs and guards stay as they are. A deliberate fix from `TYPESCRIPT_CLIENT_REFACTOR.md` will then fail its snapshot, showing exactly what the fix changed; re-record it on purpose. Over time, add plain tests that state the rules that matter most (hit chance, thrust and turn costs, power balance), since snapshots only say "same as before", not "correct".
- [ ] Delete the old client and `scripts/bundle-legacy.js`. Clean up lobby/game branches and the 1:1 structure where useful.
- [ ] Port the remaining pages (games list, ladder, game creation, recent games).

---

*(Section 5b, "Refactor later", is in `TYPESCRIPT_CLIENT_REFACTOR.md`.)*

## 5c. Backlog: separate tracks (not part of the client port)

Decided with the user 2026-11-29. Each is its own piece of work; none blocks the port. (Server-side typing was discussed and is OUT of scope, 2026-11-30: not a backlog item.)

- [ ] **CI.** There is none today. Run `yarn typecheck`, `yarn test` and `yarn build` on every push, and fail if the committed `client-ts/dist/` and legacy bundles differ from a fresh build. Later, also the PHP tests. Since melkorium and the user both work through Claude, an always-read instruction file (`CLAUDE.md`) should also say which checks to run before committing. That's cheap and covers the gap until CI exists.

## 6. Upstream sync log

Record each sync with `master`: the upstream commit merged up to, and which old-client changes were ported.

| Date | Synced to `master` commit | Old-client changes ported |
|---|---|---|
| 2026-11-27 | `72ea66069` (branch point) | — |
| 2026-11-30 | `ba216207c` (53 commits, 18 touching the client) | `officers.js` (a summary text), `savedFleets.js` (lobby notice), `ajaxInterface.js` (`autoComposeCpuFleet`, the lobby's per-slot saveable rule, one points filter), `UI/SelectFromShips.js` and `DeploymentPhaseStrategy.js` (fighters no longer stack in deployment), `UI/fighterMissionPicker.js` (Propagate, stays open after a pick, clear-spot placement), `UI/ShipTooltip.js` (card zoom, profile arcs, OSAT facing, toned colours, base rates). Unported files changed too: `gamelobby.js`, `games.js`, `UI/createGame.js`, three React files. |
| 2026-12-01 | `af1018d19` (24 commits, 6 touching the client; merged, not rebased: the branch is published) | `gamelobby.js` (`CPU_MISSING_SYSTEMS`: Gravitic Mine and Ion Field Generator added, a comment dropped). Unported: two React files and the React bundle; the legacy bundles regenerated identical to master's (the one merge conflict, in `gamelobby.legacy.bundle.js`, was build output). The lobby comparison tests caught the change before the port (252 failures), pass after; browser: `cpuMissingSystemBlock` on seven blueprints, identical in both modes. |

---

## 7. Open questions
- Talk with the other contributors (melkorium and others): are they OK with a `client-ts/` folder, merging early with the switch off, and the system-registry convention for new weapons?
- Where the class chain for the system-factory fallback comes from: server JSON or a generated map.

---

## Environment notes
- Local games (2026-11-29): the DB holds melkorium's DragTest dump, 206 test games, nearly all melkorium (slot 1) vs TutorialAccount (slot 2); every user's password is `password`. Some games are broken (4425 "All Terrain" shows no ships or terrain in either client), so use them for legacy-vs-TS parity only, never as a baseline of correct behaviour, and check a game renders in the legacy client before using it.
- Docker: `docker compose up -d --build` from the repo root. The app is at http://localhost. The DB is MariaDB on `localhost:3306`, user `root` / `fieryvoid`, database `B5CGM`.
- Docker Desktop's CLI is in `~/.docker/bin`. It was added to `~/.zshrc` on 2026-11-27.
- Node 24.22.3 LTS is in `~/.local/node`, installed from the official nodejs.org tarball with its checksum verified, and added to `~/.zshrc`. Yarn 1.22.22 is installed globally with that Node's npm. There's no Homebrew.
- Commands: `yarn build` (everything), `yarn build:ts`, `yarn watch:ts`, `yarn typecheck` (client code, then tests with Node types via `tests/client/tsconfig.json`), `yarn test`.
- To try the TS client locally: open `http://localhost/game.php?gameid=<id>&client=ts`. The browser console logs `[FieryVoid] TypeScript client loaded …`, and `window.fvClientTs` is set. Switch back with `&client=legacy`.
