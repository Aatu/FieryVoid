# TypeScript Client Plan

Port the FieryVoid browser client (the code loaded by `game.php` and `gamelobby.php`) to modern TypeScript. The old client keeps working the whole time, and a switch picks which client a page loads.

- **Branch:** `aava-new-client`
- **Started:** 2026-11-27
- **Status:** Phase 0 done. Swap plumbing done. 76 files ported (as of 2026-11-29), about 47% of the in-scope script files and about 23% of the lines (25.6k of the 113k lines; counted since batch 10 as the lines in the client scripts game.php and gamelobby.php load, vendored `client/lib` excluded; earlier figures were rougher). The big files are still ahead. Ported so far: `mathlib`, `hexagon.Offset`, `hexagon.Cube`, `HexagonMath`, `coordinateConverter`, `graphics`, `AbstractCanvas`, `Settings`, `gameOptions`, `uiEventRelay`, all 12 sprites in `renderer/sprite/`, `HexRegion`, `HexagonTexture`, `StarField`, `SimultaneousMovementRule`, `damage`, `player`, `UI/gameInfo`, `Animation`, the particle system, all ten weapon/ship effects, all eight replay animations in `animation/`, the icon containers `DeploymentIcon`, `ShipIconContainer` and `EWIconContainer`, `ShipIcon` with `FlightIcon`, `BallisticIconContainer`, the three animation strategies (`AnimationStrategy`, `IdleAnimationStrategy`, `ReplayAnimationStrategy`), `PhaseStrategy` with the Waiting, Initial, Movement, PreFiring, Fire and Replay phase strategies, and the deployment family (`hangarShared`, `DeploymentPhaseStrategy`, `MineDeployment`, `AutoDeploy`, `ReinforcementEntry`, `DeploymentDock`). Game-data fixtures (Phase 1) are waiting for test games from melkorium.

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

## 2. What the current client looks like (surveyed 2026-11-27)

### Size and layout
- `source/public/client/` has about 230 hand-written JS files and about 136k lines (not counting `lib/` and built bundles).
  - `UI/` about 44k (jQuery UI plus `UI/reactJs/`), `renderer/` about 25k, `model/` about 23k, plus the top-level managers.
- `game.php` loads about 104k of those lines:
  - about 52k used only by the game
  - about 51k shared with the lobby
- Not loaded by `game.php`: about 13k. About 9k of that is lobby-only (`gamelobby.js`, `buyHelp.js`, `lobbyEnhancements.js`, `UI/mapPreview.js`), and about 4k is the other pages.
- `client/model/hexagon/Axial.js` is loaded by no page, so skip it.

### Two worlds today
1. **Legacy global scripts (about 90%).** These have no `import` or `export`.
   - `game.php` has about 180 `<script>` tags. `scripts/bundle-legacy.js` reads those tags and joins the files, in that order, into `client/game.legacy.bundle.js` (the same for `gamelobby.php`), then shrinks them with esbuild.
   - Everything talks through globals. Rough reference counts: `gamedata` about 7.7k, `shipManager` about 6.2k, `weaponManager` about 1.4k, `mathlib` about 1.3k, `window.*` about 1.6k.
   - Most classes are constructor functions with `prototype` methods. Subclassing goes through `Object.create(Parent.prototype)` (about 75 files), and about 47 files already use ES `class`.
2. **React (about 60 files) in `client/UI/reactJs/`.** Vite builds these into `UI.bundle.js` (UMD, entry `UI.js`, `jquery` external).
   - They are already ES modules, but `.js` files with JSX inside. `vite.config.mjs` has a custom `fv:jsx-in-js` plugin for this.

Built bundles are committed to git: `UI.bundle.js`, `game.legacy.bundle.js`, `gamelobby.legacy.bundle.js` and `lib/three.shim.bundle.js`.

### Ships, weapons and systems
- **Ships are PHP only.** About 2,760 PHP files and about 276k lines under `source/server/`.
  - The client gets ships as JSON. `game.php` writes `window.staticShips = …` into the page (from `BlueprintCache::getStaticShipsJson()`), covering only the classes in that game. The lobby fetches per-faction JSON through `gamelobbyloader.php`.
  - On the client, every ship is the one generic `model/ship.js`. **Ships need types, not porting.**
  - `generateStaticShipFile.php`'s combined `ships.js` has been disabled since 08.2026, and nothing loads it.
- **Weapons and systems are hand-written JS twins of the PHP classes.** They live in `client/model/weapon/*.js` and `model/system/*.js`, about 20.5k lines and **849 classes** (PHP has about 919).
  - `model/systemFactory.js` merges the static blueprint with the live JSON and calls `new window[phpclass](args, ship)`.
  - **660 of the 849 classes are empty boilerplate.** Each is just a constructor that calls its parent, plus `Object.create`. Only about 190 have their own behaviour.

### Randomness
- **All gameplay dice run on the PHP server** (hits, damage, criticals), and the server checks submitted moves.
- The client's `Math.random()` uses are cosmetic or incidental: animations and effects, retry delays in `ajaxInterface.js`, temporary IDs in `gamelobby.js`, the random faction pick, officer video clips. `mathlib.js` has a seedable generator.
- **So the client's results are always the same for the same input:** same game data plus same player actions gives the same output. That makes it testable.

### Existing test tooling
- `tests/replay/replayHarness.php` replays real recorded games from the local Docker database and compares them against a baseline. It covers server-side snapshots, movement, hit chance, damage, criticals and hidden information. It can be reused to produce client test data.
- There are no JS tests today.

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
  - Gate 1: the `tsClient` feature flag (`Features::enabledFor`). It's on in `docker/php/varconfig.php` and absent from the live config, so live players always get the legacy client. Individual live players can be let in through `$feature_beta_testers['tsClient']`.
  - Gate 2: the player opts in with `?client=ts`. A one-year `fv_client` cookie remembers it, and `?client=legacy` switches back.
  - When both gates are open, the page adds `<script type="module" src="client-ts/dist/<page>.js">` before the legacy bundle. Module scripts run in document order with the deferred scripts, so the TS entry runs after `UI.bundle.js` and before the legacy code. One exception: in `gamelobby.php?debug` the legacy scripts are synchronous and run before it.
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
- [x] Create branch `aava-new-client`
- [x] Install Node 24.22.3 LTS (in `~/.local/node`) and Yarn 1.22.22 on the host. `yarn build` reproduces every committed bundle byte for byte.
- [x] Add TypeScript 7.0 and `tsconfig.json` (strict, `noUncheckedIndexedAccess`, `noEmit`; covers `source/public/client-ts/` and `tests/client/`). `yarn typecheck`.
- [x] Add Vitest 5 and jsdom 31 (`vitest.config.mjs`, tests in `tests/client/**/*.test.ts`). `yarn test`, `yarn test:watch`. `.gitignore` un-ignores `tests/client/` but keeps `tests/client/fixtures/` ignored.
- [x] Add the `client-ts` Vite build: `yarn build:ts` / `yarn watch:ts`, also run by `yarn build`.
- [x] Add the switch to `game.php` and `gamelobby.php` (`ClientSelector`, `tsClient` flag). Checked: both pages serve the legacy client by default, add the TS entry with `?client=ts` or the cookie, and drop it with `?client=legacy`. Flag off (live) means always legacy, and beta testers work. In the browser, `game.php?client=ts` runs `UI.bundle.js`, then the TS entry, then the legacy bundle.
- Side fix: `scripts/build-three-shim.js` passes `tsconfigRaw: {}`. Otherwise esbuild read the new `tsconfig.json` and prepended `"use strict"` to `three.shim.bundle.js`.

### Phase 1: Test setup
- [ ] Export fixtures from recorded replays (client game data per player, turn and phase, plus lobby data).
- [x] File-level legacy loader: `tests/client/support/legacyWorld.ts` runs chosen legacy files in a Node `vm` sandbox, which is enough for leaf files. Helpers: `toPlain`/`outcome` (cross-realm comparison), seeded generators (`random.ts`), `expectSameForAll` (`compare.ts`), and a recording fake THREE/canvas (`fakeThree.ts`).
- [ ] Whole-bundle harness: load `game.legacy.bundle.js` and `gamelobby.legacy.bundle.js` (unminified, `FV_NO_MINIFY=1`) in jsdom with fixtures. Needed once ported code depends on game state.
- [ ] Write the first comparison test, e.g. hit chance (`weaponManager.calculateHitChange`) on old code only, to prove the harness works.

### Phase 2: Shared types
- [ ] Types for globals: `gamedata`, `shipManager`, `weaponManager`, `mathlib`, jQuery, `THREE`.
- [ ] Types for server JSON: game data, ship, ship system, weapon, fire order, EW, movement. **Decided 2026-11-30: built from FRONTEND USAGE, not from the server.** The client only depends on the fields it reads, and types are erased at compile time, so this keeps parity with the old client at no runtime risk. Method: declare the interface (e.g. `Ship`) deliberately empty; as each ported area swaps `Any` for it, the compiler reports every field the code reads; a script collects those names from the errors, so the interface grows exactly as far as the ported code needs (the compiler finds the fields, not AI). Field TYPES are the weak spot (usage only hints: `ship.iniative > x` looks like `number`, but it's `"N/A" | number`): write the honest union where the code shows it, mark guesses `// provisional`, and make fields the code guards (`if (ship.hasAttached && …)`) optional. Server-side typing is out of scope.

### Phase 3: Gameplay logic
- [x] Incremental-swap plumbing (2026-11-27):
  - `client-ts/ported.json` lists, per page, each legacy file that has a TS version and the globals it defined.
  - `bundle-legacy.js` also builds `client/game.ts-mode.legacy.bundle.js` and `client/gamelobby.ts-mode.legacy.bundle.js` without those files. The normal bundles are unchanged.
  - `ClientSelector::legacyBundle()` picks the bundle. `ClientSelector::filterDebugScripts()` drops ported files from the `?debug` script lists, captured with `ob_start`.
  - `client-ts/publish.ts` publishes the same globals from TS, and each entry publishes exactly its page's list.
  - `tests/client/ported.test.ts` checks that every listed file is really a `<script>` on its page, defines exactly the listed globals, and that each TS entry publishes exactly that set.
  - `watch-legacy.js` also rebuilds when `ported.json` changes.
- [x] Geometry leaf files (2026-11-27): `client/mathlib.js` (game and lobby), `client/model/hexagon/Offset.js`, `client/model/hexagon/Cube.js`, `client/lib/HexagonMath.js` and `client/lib/coordinateConverter.js` (game).
  - Tests: `tests/client/mathlib.compare.test.ts` and `geometry.compare.test.ts` compare legacy and TS on tens of thousands of seeded cases, including thrown errors, `for...in` key order, and the line-of-sight drawing (as recorded THREE/canvas calls).
  - Mutation check: 5 deliberate bugs (rounding, neighbour order, enumerability, label scale, inverted condition) were each caught.
  - In the browser: an 84-case battery gives byte-identical results with `?client=legacy` and `?client=ts`, with no JS errors.
  - **Not yet checked in a real game.** The local database has no games; check once melkorium's games are in.
- [x] Second batch (2026-11-27): `client/lib/graphics.js`, `client/lib/AbstractCanvas.js`, `client/Settings.js`, `client/gameOptions.js` (game), and `client/uiEventRelay.js` (game and lobby).
  - Tests: `tests/client/ui.compare.test.ts`. Canvas drawing is compared as recorded 2D-context calls. DOM output (options panel, created canvases) runs through the real vendored jQuery 4 in jsdom, which both worlds share. Side effects are compared as logs: events, localStorage writes, console output, and the number of bound handlers.
  - Mutation check: 6 deliberate bugs. One (binding the change handler twice) was invisible in behaviour and got caught only after the test also compared jQuery's event data.
  - In the browser: a second battery gives byte-identical results in both modes. The options panel renders identically through the TS-registered ready handler.
  - Faithful bugs: `graphics.showCanvas`/`hideCanvas` reference undeclared `canvasid`/`clearCanvas`, and `drawCone` calls a missing `mathlib.getDistance`. Nothing calls them. They still throw the same errors in TS (`legacyBareGlobal()` in `legacyCompat.ts`).
- Skipped on purpose:
  - `client/helper.js` is dead: every `<script>` tag for it is commented out.
  - `client/lib/seedRandom.js` is vendored third-party code (David Bau's seedrandom 2.2) that patches `Math.seedrandom`. Leave it legacy, or later replace it with the npm package after checking the random sequences match (they drive animations).
- [x] Third batch (2026-11-27): all 12 files in `client/renderer/sprite/`: `webglSprite`, `HexagonSprite`, `ShipEWSprite`, `ShipSelectedSprite`, `ShipIniOrderSprite`, `BoxSprite`, `PlainSprite`, `LineSprite`, `BallisticSprite`, `BallisticLineSprite`, `TextSprite`, `HexNumberSprite`.
  - **Factories, not import-time code:** `webglSprite.js` does load-time work (a THREE image loader, and a shader material read from the page's `<script id="sprite…Shader">` tags). The lobby bundle imports every ported module but has no THREE. So each sprite module exports `createX(base)`, and the game page's loader runs it, reading the base class from `window` as the legacy IIFE did.
  - **Prototype chain kept exactly:** subclasses use `extends`, plus `inheritLegacyConstructor()` (the legacy `Object.create` prototypes had no own `constructor`). `BoxSprite` and `PlainSprite` inherit from webglSprite WITHOUT running its constructor, which a class can't do, so they stay constructor functions.
  - **One documented deviation:** `ShipEWSprite` and `ShipSelectedSprite` set `DEW`/`CCEW` before calling the parent constructor, which an ES class can't do before `super()`. Same keys and values, different own-key order. The test asserts exactly this difference. Nothing iterates sprite keys.
  - Faithful bug: `HexNumberSprite` (constructed nowhere) calls a commented-out `createTextureWithText` when given text. It still throws the same ReferenceError.
  - Tests: `tests/client/sprites.compare.test.ts` runs one scenario per world with a recording fake THREE, recording canvases (`installCanvasRecorder`), fake timers and stubbed `HexagonTexture`/`AssetManager`/`Image`. It covers the image-load queue (2 at a time), the WebP→PNG fallback, a double failure, texture sharing and caches, damage maps, team colours, text wrapping and image badges, about 1,000 recorded events. Guard assertions keep the scenario from going vacuous.
  - Mutation check: 8 deliberate bugs. 2 were missed at first (alpha cutoff 77 vs 76, text wrap `<` vs `<=`) because no input reached the boundary. The fake canvas now returns every alpha value and supports exact text widths (`@w=…`), and both are caught.
  - `ported.test.ts` now loads each listed file after ONLY the ported files before it, plus browser/library stubs. That enforces the load-order rule: a ported file that needs an unported legacy global while loading fails the test.
  - In the browser: every sprite type built with the real THREE and canvas gives identical state and identical texture pixel data in both modes.
- **Build finding (fixed):** the TS bundle minified class names (`Sprite` became `"i"`). Legacy code reads constructor names (`combatLog` keys on `weapon.constructor.name`), so `vite.client-ts.config.mjs` now sets `output.keepNames: true`. The comparison tests run unminified source, so a build-level check was needed: `ported.test.ts` compares every published global's name and constructor name with legacy. That also caught two singletons named differently in TS (`CoordinateConverter`, `HexagonMathClass`); their class expressions now carry the legacy names.
- **Legacy quirk:** the minified LEGACY bundle renames some inner functions (`LineSprite` → `LineSprite2`, `TextSprite2`, `BallisticLineSprite2`, `canvasid` → `canvasid2`), so production legacy and `?debug` legacy already disagree on those names. The TS port keeps the source names. The reference is the source, as in `?debug`.
- [x] Fourth batch (2026-11-28): `client/renderer/HexRegion.js`, `client/renderer/texture/HexagonTexture.js`, `client/renderer/terrain/StarField.js`, `client/gameRules/SimultaneousMovementRule.js` (game), and `client/damage.js`, `client/player.js`, `client/UI/gameInfo.js` (game and lobby).
  - `HexRegion`: grid-exact overlay geometry. Compared as exact point lists over 600 generated regions (discs, weapon arcs with centre sectors, rings with holes, speckled patches with pinches), plus footprints, signed areas and point-in-loop tests. Meshes (fill with holes, line and ribbon outlines, overlays, dispose) are compared as recorded THREE calls. Guard assertions require holes, multi-loop regions and long loops.
  - `HexagonTexture` is a singleton built with `window.graphics` while loading. The loader passes `target.graphics`, which is already ported and earlier in the list.
  - `StarField` is switched off in legacy (an early `return` in `create()` and `render()`) and constructed nowhere. Only the live behaviour is ported; the disabled starfield code is in git history.
  - The rules objects are compared against identical seeded `gamedata`/`shipManager` stubs.
  - Mutation check: 8 deliberate bugs. One (the ribbon's miter clamp) was missed, because hex-boundary loops never reach it. Arbitrary polygons with needle corners and doubled-back paths now catch it.
  - In the browser: overlay geometry, real THREE meshes, texture pixel data and rule results are identical in both modes.
- **Legacy bug found by the type checker:** `BallisticSprite`'s image-badge redraw calls `HexagonTexture.renderHexGrid(..., ctx)`, but the 5th parameter is `repeat` (a flag). So it draws into a NEW canvas that's thrown away, and the badge background is never redrawn. It's kept as-is in the port, with a comment, and should be fixed upstream in both clients.
- Not portable yet: `criticals.js` attaches to `window.shipManager` (legacy, from `ships.js`) while loading. `nebula.js` and `emStorm.js` mirror server rules over game data, so port them with the real-game fixtures.
- [x] Fifth batch (2026-11-28): `Animation` and the particle system in `client/renderer/animationStrategy/animation/`: `Animation`, `ParticleEmitterContainer`, `BaseParticle`, `StarParticle`, `ParticleEmitter`, `StarParticleEmitter`, `ParticleAnimation`.
  - **Constructor functions where legacy calls them:** 13 legacy files call `Animation.call(this)` and 5 effects call `ParticleAnimation.call(this, …)`. An ES class throws when called without `new`, so `Animation` and `ParticleAnimation` stay constructor functions until all their callers are ported. `ParticleEmitterContainer` is one too, because it sets its fields before calling its parent. `ParticleEmitter`/`StarParticleEmitter`/`BaseParticle`/`StarParticle` are classes; a class can extend a constructor function.
  - **New guard in `ported.test.ts`:** no remaining legacy file may `.call()`/`.apply()` a ported global that is an ES class. Checked by publishing `Animation` as a class on purpose: it listed every legacy caller.
  - **`ParticleEmitter.js` is listed twice in `game.php`.** Legacy runs it twice (two texture loads, the second class replacing the first). Nothing captures the first in between, so TS loads it once. `ported.test.ts` treats the first position as its place and asserts the duplicate still exists, so the note goes stale loudly if upstream removes it.
  - Faithful bugs: `getShaders()` meant to cache the shader source but re-reads the DOM every call (an inner `var` shadows the cache). `BaseParticle.setFadeIn/Out` never apply their intended default `speed` of 1000 (the test is always false).
  - Tests: `tests/client/particles.compare.test.ts`. The real vendored `seedRandom.js` is loaded into both worlds (`loadSeedRandom()`), so seeded colours are compared exactly. Particle buffers are compared via typed-array digests (`toPlain` now digests typed arrays), and the fake THREE stores buffer attributes.
  - Mutation check: 7 deliberate bugs. 3 were missed at first because of scenario gaps: freeing the particle under test reset it, the default emitter's `z` wasn't observed, and the camera was built on a different call but with the same end state. All three are fixed and caught.
  - In the browser: particle buffers, seeded colours, the star camera matrix and legacy-style `Animation.call` are identical in both modes. The only differences are legacy bundle names (`Animation2`…).
- [x] Sixth batch (2026-11-28): all ten files in `client/renderer/animationStrategy/animation/effects/`: `Explosion`, `LaserEffect`, `BoltEffect`, `MissileEffect`, `TorpedoEffect`, `BlinkEffect`, `ShipExplosion`, `SystemDestroyedEffect`, `ShipJumpPoint`, `ImpactSparksEffect`.
  - **`Explosion` must stay a constructor function, for behaviour, not just key order.** It sets its fields and THEN calls `ParticleAnimation`, whose constructor calls `this.create()`, and `create()` reads those fields. A class would run `create()` before they exist. A mutation that moves the parent call first is caught by the test.
  - The other effects call their parent first (or have none), so they are classes. Base classes are read from window while loading; collaborators (`Explosion`, `ShipIcon`, `LineSprite`, `TextSprite`, `ParticleEmitterContainer`, `BaseParticle`) at call time, like the legacy bare globals.
  - `ShipJumpPoint` ASSIGNED `prototype.constructor`, making it enumerable. `legacyPrototype()` now accepts `'constructor'` in its order list to reproduce that (weapon classes do the same).
  - The "old version" blocks at the bottom of four files are inside comments; only the live definitions are ported.
  - Tests: `tests/client/effects.compare.test.ts`. Both worlds load the same ported-file order (TS publishes straight onto `window`, as the page does), share real seedrandom, and record THREE objects, canvas calls (now with gradients), particle buffers, sounds (a fake `Audio`, each play stamped with its timeline frame), the laser's `setInterval` sound fade (fake timers) and destroyed-text timing.
  - Mutation check: 9 deliberate bugs, including "fixing" `Explosion`'s 255× white (caught: it changes the output). 2 were missed at first because of scenario gaps: `coordinateConverter.init()` was never called, so no two texts shared a hex, and the coarse timeline missed a 10 ms sound shift. Both fixed and caught.
  - In the browser: particle buffers, durations, destroyed-text timing and section losses are identical in both modes, with real THREE, ShipIcon and canvases and seeded randomness. Only the legacy bundle names differ.
- [x] Seventh batch (2026-11-28): `ShipMovementAnimation`, `LogAnimation`, `CameraPositionAnimation`, `ShipDestroyedAnimation`, `ShipJumpAnimation`, `FireAnimationHelper`, `HexTargetedWeaponFireAnimation` (in `client/renderer/animationStrategy/animation/`).
  - Constructor functions: `ShipMovementAnimation` (sets every field before calling Animation's constructor, last) and `HexTargetedWeaponFireAnimation` (never calls it, so no `active` field). The others call their parent first, so they are classes.
  - `ShipDestroyedAnimation.playExplosionSound` is ASSIGNED (an enumerable static), not a class `static` method.
  - **Real legacy bug found by the comparison test:** `HexTargetedWeaponFireAnimation`'s null-x/y guard runs after `new hexagon.Offset(null, null)`, which throws. Recorded in 5b; the test pins that both clients throw.
  - Tests: `tests/client/animations.compare.test.ts`. Curves need real maths, so the fake THREE borrows the real `CubicBezierCurve`/`QuadraticBezierCurve`/`Vector2`/`Vector3` from the `three` package. Those don't draw UUIDs from `Math.random`; real THREE objects that do would desynchronise the seeded stream between the worlds. `@types/three@0.160` was added for this (and for typing the renderer later).
  - Mutation check: 9 deliberate bugs. 1 was an EQUIVALENT mutant (changing a Bezier control point's x when only `.y` is ever read changes nothing), rechecked with a y change and caught. 2 were scenario gaps: the heading and facing pivots had the same net turn, and the log clock never landed exactly on an entry time. Both fixed and caught.
  - In the browser: movement positions, facings and headings, camera pans, log timing, firing-mode cycling and hex-fire particles are identical in both modes. Only legacy bundle names differ.
- [x] Eighth batch (2026-11-29): `AllWeaponFireAgainstShipAnimation` (704 lines), the last file in `animation/`.
  - A class (it calls its parent first). Its randomness ORDER is behaviour: it re-seeds the shared stream per fire and per shot target, so every `Math.random`/`seedrandom` call stays in the legacy order. Shots are grouped by `weapon.constructor.name`.
  - TS forbids switch fall-through, so legacy's `case "ball":` (falling into `case "torpedo":` unless it's a ProximityMine) became one shared case with an explicit `animationType === "ball" && ProximityMine` check. Same behaviour. `Animation.render`'s type now lists all seven replay arguments.
  - Tests: `tests/client/allweaponfire.compare.test.ts`. A full volley covers every animation type (laser, ProximityMine, ball, torpedo, bolt, trail, default), gravitic pull and shear, hyperspace jump, a hidden shooter, ballistics, a special launch hex, forced moves, `shiftedTo`, `skipCamera`, `fireOrderFilter`, the pre-fire path and an empty volley. It compares grouping/sort order, each animation's own fields, final scene-object positions, section losses, crit bookkeeping, mutated weapons, particle buffers and the timeline with sounds. Guard: animation types identified with `instanceof`, because legacy subclasses report `constructor.name === "Animation"`.
  - Mutation check: 10 deliberate bugs. 3 were missed at first, all data gaps: no entry differed by `calledid` alone, effect state wasn't snapshotted, and the ballistic-laser aim point was only visible in scene-object positions. All fixed and caught.
  - In the browser: a full volley with the real THREE and the page's real `Structure` class is byte-identical in both modes.
- [x] Ninth batch (2026-11-29): `DeploymentIcon`, `ShipIconContainer`, `EWIconContainer` (in `client/renderer/icon/`).
  - All three are classes. `EWIconContainer` builds six line colours with THREE while loading, so it's a factory (`createEWIconContainer()`) that only the game loader runs. `ShipIcon`/`FlightIcon`, `LineSprite`, `BoxSprite`/`PlainSprite`, `ew`, `shipManager`, `gamedata` and `webglScene` are read from `window` at call time.
  - Tests: `tests/client/icons.compare.test.ts`. It covers deployment zones with and without stencil holes, a container of ships (stacking, an attached and a detached boarder, a destroyed ship, a 14-ship dogpile, proximity lookups at both zoom paths, zoom on new and existing icons), and EW lines of all five types (create, update, remove, hidden ships, highlight on and off, zoom).
  - Mutation check: 9 deliberate bugs. 4 were missed at first, all scenario gaps: the dogpile never reached the 35 offset cap, no proximity probe fell between 10 and 12 units, the highlighted width was only snapshotted after un-highlighting, and the hidden ship had no EW so it returned before the hidden check. All fixed and caught.
  - In the browser: deployment zone meshes (stencil settings included), EW line meshes, highlight and zoom state are identical in both modes with the real THREE. Only legacy bundle names differ.
- [x] Tenth batch (2026-11-29): `ShipIcon` (3,100 lines) and `FlightIcon` (in `client/renderer/icon/`).
  - Both stay constructor functions. FlightIcon sets its fields and then calls `ShipIcon.call(this, ...)`, and ShipIcon's constructor calls the overridable `create()`, which FlightIcon's version needs those fields for. Both are factories run by the game loader: `createShipIcon()` starts three texture loads while loading, and `createFlightIcon(ShipIcon)` builds its prototype from ShipIcon's. A flight's `constructor` is ShipIcon, as in legacy. `AssetManager` (its own deferred script, ahead of the TS module on the page) is now a load-time stub in `ported.test.ts`.
  - Ported by a checked mechanical conversion: the legacy source with `this:`/parameter types added, `var` to `let`/`const` and globals read from `window`. A normalising diff against the legacy file shows only types, comments and the factory wrapper. `noUncheckedIndexedAccess` reads in the pixel loops got type-only `!` (an out-of-range read is still `undefined`, as in legacy).
  - Tests: `tests/client/shipicon.compare.test.ts`. It covers construction of every kind (own, enemy with a gappy movement object, drifting terrain, vortex, unusable movement, flight), movement registry and queries (live and replay), markers, selection on touch and mouse, every `showWeaponArc` branch, intercept and structure arcs with labels, BDEW/MDEW, targeted and declared areas, the EDF disc and its z compensation, and the destroyed-section damage maps on synthetic hull art: tear, char, fire, loose pieces, bevels, long and two-section hulls, fallback bearings, a superseded load and unreadable art. The fakes gained `CircleGeometry`, `Object3D.userData` and a real `createImageData`; the real three `Vector3` is used for outline maths.
  - Mutation check: 26 deliberate bugs. 2 are equivalent: the side-label `> 0`/`>= 0` gives the same word either way, and the bevel loop's `<`/`<=` only adds a line at the original surface height, where nothing is cut. 8 were missed at first, all scenario gaps, and all are now caught. The fixes: a `value` on moves that open a new hex, a 1-team game, a link wedge that starts inside a jammed arc, and a 240..300 arc. That arc matters because only `addToDirection`'s wrap-around keeps the float dust of an unrounded facing (`60 + 119.99999999999999` rounds to exactly 180). The last three needed hull art (a lobe at 21% of the main core, a flush pod on a spine, a three-step fringe), found by running the legacy pixel functions over shape variants in Node.
  - In the browser: an icon with weapon, shield, detector, straight, structure, BDEW, MDEW, EDF and declared overlays, plus a flight, built with the real THREE and the page's `Weapon` class. Its 36-node scene tree (geometry digests included), enumerable keys and statics are identical in both modes.
- [x] Eleventh batch (2026-11-29): `BallisticIconContainer` (2,540 lines, in `client/renderer/icon/`).
  - A constructor function, run as a factory for the legacy IIFE's shared dust/nebula/storm texture caches. Nothing touches THREE while loading, so every global is read from `window` at call time, where the legacy code named it. `gamedata` is a parameter in most functions and the global in a few, so the port left all globals bare and let the compiler point at the 16 unresolved uses: scope-correct by construction. `MolecularSlicerBeamL` goes through `legacyBareGlobal` (a ReferenceError if it's missing, as in legacy). The normalising diff against legacy shows only types, comments, the factory wrapper, and two forced rewrites: an object literal with duplicate keys keeps the effective (later) value, and `updateBallisticIcon` gained a rest parameter for the extra arguments legacy passes it.
  - Tests: `tests/client/ballistic.compare.test.ts`. It runs three rounds of `consumeGamedata` (live, firing phase, replay) over 33+ kinds of fire order: splashes of every size, flares, homing, support, prefire, jump points, gate signals, exits, multi-mode names, sweeps, grav nets, special launch hexes, Transverse Jump detection, persistent plasma, abduction and hidden hexes. They run with terrain, the dust zone (clumps and full board), nebula, EM storm, the EDF net, Sensor Charge courses with labels and reach fans, and reinforcement and jump-point markers. Then come the refresh, visibility, zoom, line-toggle and hex-number methods. Guards check every round completes (a round that threw identically in both worlds would otherwise hide in `outcome()`), every board-feature kind appears and every line colour is hit. The fake THREE gained plane-geometry attributes and geometry `clone()`.
  - Mutation check: 38 deliberate bugs, all caught. 7 were missed at first, all scenario gaps: a FlareGenerator with no firing modes, an even dust-clump hex count (floor = ceil), no hex two away from an EDF cluster, no Ion Storm that splashes, a Flare whose target ship was already targeted, and zoom widths given to line sprites that later rounds replace. The zoom call is now recorded at the sprite, because `BallisticLineSprite.setLineWidth` is empty.
  - In the browser: a container fed fire orders and board features with the real THREE and sprites. Its 122-node scene tree, scene-object keys and signatures, icons, lines and enumerable keys are identical in both modes.
- [x] Twelfth batch (2026-11-29): `AnimationStrategy` (with the `replayPlaybackRate`/`applyReplayPlaybackRate` globals), `IdleAnimationStrategy`, `ReplayAnimationStrategy` (1,430 lines), in `client/renderer/animationStrategy/`.
  - All three are classes. Every caller of `AnimationStrategy.call` is ported now, and Replay calls it with no arguments and then sets its own fields, so `super()` keeps the order. Idle and Replay inherit `constructor` (no reset in legacy). Replay's methods stay assigned prototype properties in legacy order, typed through a local interface merged with the class. `applyReplayPlaybackRate` has its name cleared to `''`, like the anonymous legacy function, because the names guard compares it.
  - **Found by reading the page order:** `ReplayAnimationStrategy.js` loads BEFORE `animation/Animation.js`. (The earlier `client/renderer/Animation.js` defines a lowercase `window.animation`.) So when it loads, `Animation` is the BROWSER'S built-in Web Animations constructor, and its three helper animations (`PreFireMovementAnimation`, `TerrainDriftAnimation`, `SyncedIconAnimation`) inherit from that, not from the game's Animation. Their constructors still call the game's (`window.Animation` by then). Confirmed on the real page: the drift helper reports `constructor.name === "Animation"` (built-in), has `playState`, and is not `instanceof` the game's Animation. The port reproduces it: its loader passes in whatever `window.Animation` is at that point. jsdom has no Web Animations, so the tests stand it in as a browser stub. `globalsDefinedBy` now counts a stub that a file overwrites as defined (`animation/Animation.js` replaces it).
  - **So `Animation` must stay a constructor function** while those helpers keep their faithful built-in prototype (a function can't both inherit from the built-in and call a class constructor). `ParticleAnimation` is called by the ported effects only, so it could become a class together with them. That's a refactor, not a port step.
  - Tests: `tests/client/strategies.compare.test.ts`. The base clock (delta, gaps, hidden tab, speed, direction, published rate), the controls, the rate clamp and the `removeAnimation` quirk; Idle's update; and Replay built over a fleet that walks every path. That fleet covers terrain drift (moved, turned only, still), attached pods (before the host, detaching, held), stealth, hangar launch, gravity pulls, hex pre-fire and own-hex move matching, per-ship pre-fire moves, multi-target volleys, vortices, destruction, jumps, removal rules, flights and section loss. It runs in all three modes and plays through a mocked clock with pause and rewind. The animation classes are recording stubs here; they have their own comparison tests.
  - Mutation check: 34 deliberate bugs. 2 are equivalent: a pod's index can never equal its host's, and `group` is always `[ship]`, so "camera from the host" can't differ. 6 were missed at first, all scenario gaps (an empty animation list, a heading-only drift hidden by a positional one, a pod flag the stub didn't record, an x-only hex match, unresolved volley orders outside the filter sample, no facing wrap). All fixed and caught.
  - In the browser: a real replay (real ShipIcons, ShipIconContainer and every real animation class) gives the same timeline times, durations, built-in inheritance, icon positions and facings through playback, keys and statics in both modes. Only legacy bundle names differ.
- [x] Thirteenth batch (2026-11-29): `PhaseStrategy` (2,090 lines) and the Waiting, Initial, Movement, PreFiring, Fire and Replay phase strategies (3,930 lines in all), in `client/renderer/phaseStrategy/`. The deployment family (Deployment, MineDeployment, AutoDeploy, ReinforcementEntry, DeploymentDock, about 4,600 lines) is the next batch.
  - All constructor functions. `PhaseStrategy` must stay one, because the still-legacy `DeploymentPhaseStrategy` calls `PhaseStrategy.call(this, ...)`. The subclasses stay ones too, for one uniform checked conversion; making them classes is a refactor for after the deployment batch. Each subclass is a factory taking the base from the loader target (its prototype is built while loading), and reads `window.PhaseStrategy` where legacy named it at call time.
  - **Tooling: `scripts/ts-port/`** (see its README). `convert.py` turns a legacy IIFE into a TS factory with types and a generated interface. `fix.py` fixes compiler errors by position, prefixing `window.` ONLY for names that really are client globals (collected by `globals.py` from the legacy files and `ported.json`) and reporting any other unresolved name. That caught `InitialPhaseStrategy.selectShip`'s `menu`, assigned before its `var` declarations, which now gets one function-level `let`. `normdiff.py` diffs the TS, types stripped, against legacy: every file shows only the wrapper, the base-from-target prototype, that scope fix and one cast. A loop-closure scan found no `let`/`var` difference.
  - **Tests: `tests/client/phase.compare.test.ts`, on a new `support/recorder.ts`.** A recorder is a proxy that logs every read, call, `new` and assignment by path, answering only where a branch needs a real value. It stands in for the dozens of collaborators these event hubs talk to, identically in both worlds. For each of the seven strategies the test constructs it, activates it, then fires EVERY `on…` handler (legacy prototype order) with four payload variants (own/enemy/hidden ships, left/right/no button, one/two/many/no units near, keys up and down, LoS on, friendly fire, hex weapons selected, special systems), plus extra single-unit clicks and hovers. Then it calls every other method and runs update, done, deactivate and a selection while inactive. It compares the call log, every outcome, the DOM after each step and the final state. Guards: every strategy activates, over 2,000 calls are logged, and under a third of calls throw.
  - Mutation check: 32 deliberate bugs, 31 caught. 1 is equivalent: `mathlib.showLoS` computes whether the line is blocked and discards the answer, so its target hex isn't observable. 16 were missed at first, all scenario or harness gaps. The fixes: DOM snapshots after each step (later calls overwrote the header), a fourth payload variant, a ruler set up before toggling LoS, real `blockedHexes`, initiative values that make ships pending, a rolled ship, and summaries that keep a move with `id: -1` in full rather than as `#-1`.
  - In the browser: on the real page (game 1's replay), each of the six strategies goes through construct → activate → board events → update → deactivate against the page's real containers and managers. The 123 enumerable keys, every outcome, the phase header, the instance state and the statics are identical in both modes; only legacy bundle names differ.
- [x] Fourteenth batch (2026-11-29): the deployment family, 5,060 lines: `client/hangarShared.js` (game and lobby), and `DeploymentPhaseStrategy`, `MineDeployment`, `AutoDeploy`, `ReinforcementEntry`, `DeploymentDock` in `client/renderer/phaseStrategy/`.
  - `DeploymentPhaseStrategy` is a constructor function like the other strategies; its loader also passes the target, because the legacy file defines `validateMineDeploymentHex`, `validateAllDeploymentGlobal` and `validateDeploymentPositionForShip` while loading. The other five are singleton modules: `convert.py --module 1` turns the IIFE into `createX()` returning the same object. `DeploymentDock` aliases `HangarShared`'s functions while loading (so `hangarShared.js` loads first, as on the page), and defines four globals after its IIFE, ported as `publishDeploymentDockGlobals(target)` (anonymous functions, so their names stay `''`).
  - Type-only fixes after `fix.py`: `Any` on object literals indexed by string, `!` on `getElementById` and array reads, `(window.confirm as Any)` for the legacy `confirm.js` object (it replaces the browser's `confirm`, whose DOM type is a function), and two `@ts-expect-error` for calls with an extra argument the callee ignores. The normalising diff shows only those, the wrappers and the restored file headers.
  - **No remaining legacy file calls `PhaseStrategy.call`** (PhaseDirector only uses `new`), so the strategies could now become classes. That's a refactor, not a port step.
  - Tests (four new files; the phase harness moved to `support/phaseScenario.ts` so both strategy tests share it):
    - `hangar.compare.test.ts`: every `HangarShared` function over 4,000 seeded hangars/flights/carriers plus every category pair; `DeploymentDock` over 60 seeded fleets × 160 seeded API calls (queue/unqueue on hangars, rails and bays, planning, the four globals), comparing each result, the stub log and the final fleet; plus a hand-built custom-fighter/category-cap case.
    - `deployment.compare.test.ts`: the generic strategy pass, then placements inside/outside the zones, terrain and one-per-hex blocks, arrivals and legacy rides, the LCV/bay/arrival-flight dock picks, shift-stacking, double-click, and grid sweeps of the validate… globals (mine rule at single-hex resolution), in three variants (ships to deploy or not, a wave with only optional placements left). It needs `coordinateConverter.init()`: without it every hex maps to (0,0) and the zone geometry is degenerate, which an early version of the test silently was.
    - `minedeploy.compare.test.ts` (MineDeployment and AutoDeploy) and `reinforcement.compare.test.ts`: the modules driven through their real DOM (pointer drags, dialogs, panels, menus, manifests), seeded randomness for mine placement, held `$.ajax` requests answered by hand, fake timers at the exact toast boundaries.
  - `ported.test.ts` now derives its list of published globals from `ported.json` instead of a hand-kept copy (the lobby check failed on `HangarShared` because the copy lacked it).
  - Mutation check: 118 deliberate bugs, all caught except 9 equivalent ones. HangarShared/DeploymentDock 25 (3 equivalent: `<=` after an equality return, `parseInt(...) === null`, and a mutation in the dead `lcvRailFreeForDeploy`); DeploymentPhaseStrategy 29 (4 equivalent: the box's x edge and the mine zone's `<=` can't land exactly on a hex at hex size 50, `==`/`===` on numeric teams, and a shift check the outer condition already implies); MineDeployment 14; AutoDeploy 24 (2 equivalent); ReinforcementEntry 26 (14 at first, then 12 more after widening). Every miss that wasn't equivalent was a scenario gap and is now caught, among them: the leftover LoS toggle that short-circuited selection, consecutive clicks counted as double-clicks, a drag exactly 8px, a "no button" drag that was really button 0 (a default parameter), and no unit with `base` set.
  - In the browser: on the real page (game 3672, as player 3 on turn 1), the modules over the page's real ships and systems, and a DeploymentPhaseStrategy built on the page's real containers (activate, zones, placements, ship clicks, a validate grid, deactivate) give identical data in both modes. The only difference is the wall-clock click timestamp.
- [ ] Next candidates: the renderer core (`webglScene`, `PhaseDirector`, scrolling and zooming), or `criticals.js` once `ships.js` is ported.

#### How to port a legacy file (recipe used so far)
1. **Check it's portable now.** It may use legacy globals only inside functions, never at the top level (load-order rule). `ported.test.ts` enforces this once the file is listed. If the file does load-time work that needs a browser/library API the lobby lacks (THREE), export a factory and run it from the game loader instead of at import time. Run `grep` for reassignments of what it defines, and check how other files use it (`new`, `instanceof`, `for...in`, prototype patching).
2. **Write `client-ts/<same path>.ts`** with the same names, method order and behaviour, comments kept. Keep loose `==` and `parseInt` where the legacy code had them. Read still-legacy globals as `window.X` at call time (declare them in `legacyGlobals.d.ts`), and import already-ported modules directly.
3. **Classes:** use `declare` for fields (no class-field initialisers), put shared tables on the prototype as the legacy file did, and call `legacyPrototype(Class, [legacy method order])` so methods are enumerable like legacy prototype methods. Keep object literals as object literals. **But keep a constructor FUNCTION if any unported legacy file calls it as `Name.call(this, …)`** (legacy subclassing); `ported.test.ts` fails otherwise. Subclasses ported from `Object.create(Parent.prototype)` need `inheritLegacyConstructor()`, and a legacy constructor that sets fields before calling its parent stays a function too, to keep key order.
4. **Publish:** add the file and its globals to `ported.json` for every page that loads it, **in the page's script order**, and add a loader in `publish.ts` that does what loading the legacy file did: set its globals and repeat any load-time side effects (e.g. `gameOptions` registering a jQuery ready handler, `Settings` reading localStorage). Never load it on a page that didn't load the legacy file. If moving a load-time side effect earlier (the TS entry runs before the whole legacy bundle) could reorder it relative to legacy files that came BEFORE it, check those files have no such effects of the same kind.
5. **Comparison tests** in `tests/client/*.compare.test.ts`: load the legacy file(s) with `createLegacyWorld`, run seeded inputs and edge cases through both with `expectSameForAll`, and compare object shapes (`forInKeys`). Then break the TS code on purpose once or twice and confirm the tests catch it.
6. **Run** `yarn typecheck`, `yarn test`, and `yarn build` (rebuilds the ts-mode bundles and `client-ts/dist`). Check `?client=ts` in the browser against `?client=legacy`. Run the same calls in both, then compare the data (save one side to localStorage and diff on the other). The browser check runs the BUILT bundle, which is how the minified-names problem was found.
   - When a mutant survives, first ask whether it is EQUIVALENT (it can't change behaviour, like an unread value). If so, mutate something observable instead. Otherwise it's a scenario gap: widen the inputs until it's caught.
   - Tips: share real jQuery between worlds with `loadJQuery()`. Record 2D canvas calls with `createRecordingContext()` and THREE with `createFakeRenderer()`. Give a legacy world stubs for what the file needs while loading (`createLegacyWorld(files, { localStorage, jQuery })`). If two behaviours can only differ in internal state (e.g. duplicate handlers), compare that state too.
7. **Upstream changes to a ported legacy file** make its comparison tests fail, because the legacy file is the reference. Port the change to the TS file until they pass again.
- [ ] `model/`: `ship`, `shipSystem`, base systems.
- [ ] `systemFactory` registry and dropping the empty classes. Port the about 190 classes with real behaviour.
- [ ] Managers: `ships`, `systems`, `power`, `ew`, `movement`, `weaponManager`, `criticals`, `damage`, `officers` …
- [ ] Lobby logic: `gamelobby`, `buyHelp`, `lobbyEnhancements`, `savedFleets`.
- [ ] Each file is guarded by comparison tests before the next one starts.

### Phase 4: UI and renderer
- [ ] React to `.tsx`. Remove the `fv:jsx-in-js` Vite plugin once no JSX lives in `.js` files.
- [ ] jQuery UI files in `UI/`.
- [ ] `renderer/` (Three.js), comparing the data handed to the scene.
- [ ] Then upgrade `three` as its own step.

### Phase 5: Switch-over
- [ ] Play-test behind the switch with real players.
- [ ] Make the TS client the default, keeping the old one as a fallback.
- [ ] Delete the old client and `scripts/bundle-legacy.js`. Clean up lobby/game branches and the 1:1 structure where useful.
- [ ] Port the remaining pages (games list, ladder, game creation, recent games).

---

## 5b. Refactor later (dubious things found while porting)

The port copies legacy behaviour exactly, bugs included, so the comparison tests stay meaningful. Anything that looks wrong goes here instead of being fixed in passing. Fix these AFTER the switch-over, or in BOTH clients at once (the comparison tests would otherwise fail), and add a test that pins the new behaviour.

**Likely bugs**
- `BallisticSprite` image badge: `HexagonTexture.renderHexGrid(..., ctx)` passes a canvas context as the 5th argument, which is the `repeat` flag. So the redraw goes into a throwaway canvas, and the badge background is never redrawn after the image loads. (Found by the type checker.)
- `Explosion`'s `getCoreColor()` calls `THREE.Color.setRGB(255, 255, 255)`. `setRGB` takes 0–1, so this is a 255× over-bright "white". Probably meant `(1, 1, 1)`, but the look players know comes from the current value, so change it deliberately.
- Random explosion types: `["gas", "pillar"][Math.round(Math.random() * 2)]` (BoltEffect, MissileEffect, TorpedoEffect, BlinkEffect, ShipExplosion) can pick index 2, which is `undefined`, so `Explosion` falls back to `'gas'`. The result is ~75% gas / 25% pillar rather than 50/50. `LaserEffect` uses `Math.round(Math.random())` (50/50). Decide which is intended.
- `Explosion.createPillars()` passes `{ angle, activationTime }` to `createShootOff()`, which ignores `args.activationTime` and rolls its own.
- `SimultaneousMovementRule.getShipCategoryIndex()`: when no category matches, `index` stays `null` and it returns `categories.length - null` = `categories.length`.
- `BaseParticle.setFadeIn/setFadeOut`: the intended default `speed = 1000` never applies (`!(typeof speed) === "undefined"` is always false).
- `ParticleEmitter`/`StarParticleEmitter` `getShaders()`: the shader-source cache never works (an inner `var` shadows it), so the DOM is read on every emitter construction.
- `StarParticleEmitter.render()` (zoom 1) builds a new `OrthographicCamera` every time, assigns a non-existent `camera.setPosition`, and computes a `customMatrix` local that is never used.
- `HexTargetedWeaponFireAnimation`: the guard for fire orders "that store null for x/y (e.g. CaptorMine)" runs AFTER `new hexagon.Offset(x, y)`, which throws for `x === null` (`typeof null === 'object'`, then `null.q`). So the guard only helps when x/y are missing, and a real null crashes the replay. (Found by the comparison test; both clients throw the same TypeError, and the test pins it.)
- `HexTargetedWeaponFireAnimation` cycles `weapon.changeFiringMode()` until the fired mode is current. That mutates the weapon during a replay and loops forever if the mode never matches. Its no-projectile colour `new THREE.Color((0 / 255, 0 / 255, 0 / 255))` is a comma expression, so it is `Color(0)`.
- `AllWeaponFireAgainstShipAnimation`: `weapon.specialPosNoLauncher && weapon.fireOrders.targetid != -1` reads `targetid` off the fire-order ARRAY (always `undefined`, so always true); probably meant `fireOrders[0].targetid`. It also mutates the weapons it animates (`animationExplosionScale`/`noProjectile` from their per-mode arrays), computes an unused `animationColor`, and repeats the `Color((0 / 255, 0 / 255, 0 / 255))` comma expression.
- `AllWeaponFireAgainstShipAnimation`'s `getShotTargetVariance` re-seeds the shared random stream with the fire's id on every call, so every shot of one fire gets the same base offset (only the per-shot spread differs), and every random draw after it in the same fire (e.g. `divideDamage`) restarts from that seed.
- `CameraPositionAnimation` ignores a passed `endTime` (only "not passed" sets 300, so a passed value leaves 0), and its `render()` never forwards `paused`, so `smoothMove`'s paused check is always false.
- `SystemDestroyedEffect.cleanUp()` resets `destroyedTexts` to `{}` instead of `[]`, so any `add()`/`render()` after a cleanup throws. (The comparison test pins this: both clients throw a TypeError.)
- `ShipJumpPoint` asks `Explosion` for a `"swirl"` type that doesn't exist (falls back to gas), passes an `update` callback nothing calls, and uses the colour string `"cyan"`, which writes NaN into the colour buffer. It also builds 300 swirl Explosions plus 20 bursts per jump point.
- `ShipIconContainer.getHexOffset`: the filter keeping only icons that came from the same previous hex is commented out, so every better-initiative ship in the final hex adds to the stacking offset, wherever it came from. The offset direction still uses this ship's own previous hex.
- `EWIconContainer.onZoomEvent`: zooming out past 0.5 rescales the line widths, but zooming back in only resets `zoomScale` and leaves the widths small until the next gamedata update.
- `EWIconContainer.getColor()` returns `undefined` for an unknown type, and `LineSprite` gets that as its colour.
- `PhaseStrategy.deactivate()` calls `this.shipIconContainer.getArray(icon => {...})`, passing the callback to `getArray` (which takes nothing) instead of to `forEach`, so the side sprites and highlights it means to clear are never touched.
- `mathlib.showLoS()` computes whether the line of sight is blocked (`checkLineOfSightSprite`) and throws the answer away; nothing is drawn from it.
- `ReplayPhaseStrategy` sets `soundTriggered` on `ShipJumpAnimation`s, which have no such field (only `ShipDestroyedAnimation` reads one); `InitialPhaseStrategy` and `FirePhaseStrategy` keep commented-out old `selectShip` versions.
- `ReplayAnimationStrategy`'s helper animations inherit from the browser's built-in Web Animations `Animation`, by load order rather than intent (see the twelfth batch). Whoever refactors it should make them extend the game's Animation, which then lets Animation become a class.
- `AnimationStrategy.removeAnimation()` filters with `animation !== animation`, which is always false, so it removes EVERY animation, then deactivates the one it was given.
- `ReplayAnimationStrategy.animateMovement` builds `group = [ship]` and never adds to it (pods go to `podsToSync`), so the per-member loop, `maxDuration` and the "camera from the host" condition are generality that can't do anything.
- `ShipIcon.getMovementAfter()` indexes with a `for...in` key, a STRING, so `i + 1` concatenates ("2" + 1 = "21"). It returns null, or a move far down the list once there are 21+. (`getMovementBefore`'s `i - 1` happens to coerce correctly.)
- `ShipIcon.getFacing()`/`getHeading()` are getters that WRITE: `getFacing` sets the prow arrow's rotation, and `getHeading` (unused, its comment says so) sets the heading arrow from its argument. `FlightIcon.setOpacity()` is a TODO that only logs to the console.
- `BallisticIconContainer`: `getByTargetIdOrTargetPosition` compares an icon's `position` (a `hexagon.Offset`: q/r) with a game position's `x`/`y`, so the position match never fires and only the target-id match dedupes target hexes. And outside deployment `consumeGamedata` resets every `launchPosition` to `[]`, so `getByLaunchPosition` never matches an icon from an earlier round.
- `BallisticIconContainer.updateBallisticLineIcon()` destroys the line's sprite and then builds a NEW line icon with the same id (pushed alongside), keeps the old icon (marked used) and shows/hides its destroyed sprite. Every update of a ship-targeted line adds another entry.
- `BallisticIconContainer.onZoomEvent()` rescales line widths through `BallisticLineSprite.setLineWidth()`, which is empty, so it does nothing. `consumeGamedata` calls `generateBallisticLines` twice in a row; lines ask `targetIcon.getLastMovement(turn)`, which takes no argument; `updateBallisticIcon` is passed four arguments and takes one.
- `FlightIcon.hideDestroyedFighters()`/`hideFighters()` index `fighterSprites` by `fighter.location`, though the sprites are pushed in fighter order, so they only line up while locations are 0..n-1 in order. `FlightIcon.create()` puts its EW sprite at z -1 and leaves it visible, where `ShipIcon.create()` uses -2 and hides it.
- `DeploymentPhaseStrategy.deselectShip` passes three arguments to `hideDeploymentArea(ship, sprites)`; `showEnemyDeploymentAreas`/`showAlliedDeploymentAreas` compute an unused `slot`; `validateMineDeployment` redeclares `hexPositionInGame`/`offsetPosition` with `var`; `getValidDeploymentCallback` logs "ONLY BOX DEPLOYMENT TYPE…" on every hex test for a non-box slot; `deactivate` keeps a commented-out `location.reload()`.
- `DeploymentDock.lcvRailFreeForDeploy` is defined and never called.
- `MineDeployment`: `_showCountDialog`'s `initialTotal` loop is dead (both branches set `current = 0`); a `selectAll` function is declared inside a `for` loop; the click path calls `fromGameToHex(gamePos, true)` with an argument nothing reads; any tiny click switches mine mode off.
- `AutoDeploy`: Shuffle increments `_shuffleSeed` even while a request is out (the busy check is inside `_request`), skipping a layout; `_maxGroups` leaves out flights of any size; `onButtonClicked` computes `_units()` twice.
- `ReinforcementEntry`: the manifest's typed-speed handler uses `gamedata.getShip(...) || {}`, so an unknown `data-shipid` is clamped as a plain 0-10 value with no osat/base check; `manageReinforcements` opened while its menu is already open stacks a second dialog instead of reusing it.
- `game.php` lists `renderer/animationStrategy/animation/ParticleEmitter.js` twice, so legacy loads its texture twice and defines the class twice. The TS client loads it once.

**Dead or switched-off code**
- `BallisticIconContainer.js` keeps SUPERSEDED commented-out copies of `generateTerrainHexes` and `generateSplashHexes`; its `hexNumberIcons`/`hexNumbersGenerated` fields are never used; the mode table's 'Defensive Plasma Web'/'Defensive Sand Caster' entries have no text and a duplicated `color` key (`'', '#787800'`); and its two Flare branches for a ship target differ only in the sprite's z.
- `ShipIcon.js` loads `directionOfMovement.png` and `directionOfProw.png` as textures at load time and never uses them (the sprites load the images themselves); every texture there also sets `colorSpace` twice. `getMovements` is commented out, and the `ignore` parameters of `getFirstMovementOnTurn`/`getLastMovementOnTurn` are unused.
- `client/helper.js`: every `<script>` tag for it is commented out (old in-game help).
- `StarField`: `create()`/`render()` start with `return;`, and nothing constructs it. `StarParticle`/`StarParticleEmitter` exist only for it.
- `HexNumberSprite`: constructed nowhere, and its text path calls a commented-out `createTextureWithText` (ReferenceError).
- `graphics.showCanvas`/`hideCanvas`/`drawCone`: reference `canvasid`/`clearCanvas`/`mathlib.getDistance`, which don't exist. Never called.
- `gameOptions.applyShipTooltipOpacity`: its option is commented out.
- Commented-out "old version" copies at the bottom of `BoltEffect.js`, `LaserEffect.js`, `TorpedoEffect.js`, `ShipExplosion.js` (and a "rewriting but leaving original code" block in `damage.js`).
- `BlinkEffect.render()` computes an unused `explosionTime` next to a commented-out sound.
- `CameraPositionAnimation`'s `instantMove`, and `ShipMovementAnimation`'s `drawRoute` debug helper and first `turnCurve` (overwritten on the next line): never used. Commented-out "old version" blocks at the bottom of `ShipDestroyedAnimation.js` and `ShipJumpAnimation.js`, and a commented-out old constructor in `HexTargetedWeaponFireAnimation.js`.

**Duplication to fold together**
- `EWIconContainer.consumeGamedata` and `updateForShip` repeat the same five `ew.getOffensiveEW` calls per ship pair (one per type); a loop over the types would do. `updateForShip` reads the global `gamedata` while `consumeGamedata` takes it as an argument. Its constructor's `coordinateConverter` parameter is unused.
- `ShipIconContainer.getById` and `getIconById` are the same function. `getIconsInProximity` has a stray `;` after its `if`.
- `BlinkEffect` ≈ `TorpedoEffect` (identical particle code), and `MissileEffect` ≈ `BoltEffect` plus a trail. A shared base or helper would do.
- `BaseParticle`/`StarParticle` and `ParticleEmitter`/`StarParticleEmitter` are near-copies.
- `ShipDestroyedAnimation` and `ShipJumpAnimation` repeat the same forced-move position rule (`getDestroyedPosition`/`getJumpPosition`, which `FireAnimationHelper` also has) and the same fade-out code.
- `ShipSelectedSprite` sets `DEW`/`CCEW`, which it never uses (copied from `ShipEWSprite`).
- `SystemDestroyedEffect`'s `getSprite()` has identical structure/non-structure branches.
- `BallisticSprite`'s and `HexNumberSprite`'s text textures; `LineSprite`/`TextSprite`/`BallisticLineSprite` repeat webglSprite's show/hide/setPosition.

**Structure (do once the callers are ported)**
- Legacy-style subclassing (`Base.call(this)`, `Object.create(Base.prototype)`) is why `Animation`, `ParticleAnimation`, `ParticleEmitterContainer`, `Explosion`, `BoxSprite`, `PlainSprite` and the eight phase strategies are still constructor functions (nothing legacy calls `PhaseStrategy.call` any more). Turn them into classes when nothing calls them that way (`ported.test.ts` tells you).
- `AbstractCanvas.create()` builds every canvas through a jQuery HTML string with debug styling (red border, absolute position) even when it isn't appended.
- `Settings.set()` logs every change to the console.
- `coordinateConverter.hexlenght` (typo; other legacy code may read it, so rename everywhere at once).
- The legacy bundler (`bundle-legacy.js`, esbuild minify) renames some inner functions (`LineSprite` → `LineSprite2`), so `.name` differs between production and `?debug` legacy. Moot once the legacy bundle is gone.
- `seedRandom.js` (vendored seedrandom 2.2) → the npm package, after checking the sequences match.
- `LaserEffect` starts a `setInterval` per shot to fade its sound.

## 5c. Backlog: separate tracks (not part of the client port)

Decided with the user 2026-11-29. Each is its own piece of work; none blocks the port. (Server-side typing was discussed and is OUT of scope, 2026-11-30: not a backlog item.)

- [ ] **CI.** There is none today. Run `yarn typecheck`, `yarn test` and `yarn build` on every push, and fail if the committed `client-ts/dist/` and legacy bundles differ from a fresh build. Later, also the PHP tests. Since melkorium and the user both work through Claude, an always-read instruction file (`CLAUDE.md`) should also say which checks to run before committing. That's cheap and covers the gap until CI exists.

## 6. Upstream sync log

Record each sync with `master`: the upstream commit merged up to, and which old-client changes were ported.

| Date | Synced to `master` commit | Old-client changes ported |
|---|---|---|
| 2026-11-27 | `72ea66069` (branch point) | — |

---

## 7. Open questions
- Talk with the other contributors (melkorium and others): are they OK with a `client-ts/` folder, merging early with the switch off, and the system-registry convention for new weapons?
- Where the class chain for the system-factory fallback comes from: server JSON or a generated map.

---

## Environment notes
- Docker: `docker compose up -d --build` from the repo root. The app is at http://localhost. The DB is MariaDB on `localhost:3306`, user `root` / `fieryvoid`, database `B5CGM`.
- Docker Desktop's CLI is in `~/.docker/bin`. It was added to `~/.zshrc` on 2026-11-27.
- Node 24.22.3 LTS is in `~/.local/node`, installed from the official nodejs.org tarball with its checksum verified, and added to `~/.zshrc`. Yarn 1.22.22 is installed globally with that Node's npm. There's no Homebrew.
- Commands: `yarn build` (everything), `yarn build:ts`, `yarn watch:ts`, `yarn typecheck` (client code, then tests with Node types via `tests/client/tsconfig.json`), `yarn test`.
- To try the TS client locally: open `http://localhost/game.php?gameid=<id>&client=ts`. The browser console logs `[FieryVoid] TypeScript client loaded …`, and `window.fvClientTs` is set. Switch back with `&client=legacy`.
