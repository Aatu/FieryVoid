# TypeScript Client Plan

Port the FieryVoid browser client (the code loaded by `game.php` and `gamelobby.php`) to modern TypeScript. The old client keeps working the whole time, and a switch picks which client a page loads.

- **Branch:** `aava-new-client`
- **Started:** 2026-11-27
- **Status:** planning done; Phase 0 not started

---

## 1. Decisions

| Decision | Why |
|---|---|
| **Same repo, on a branch.** No separate `fieryvoid-client` repo. | The client is tightly tied to the PHP backend: `game.php` writes data straight into the page, and the endpoints are ad hoc. The backend will never be a clean API contract. |
| **New code in its own folder, `source/public/client-ts/`.** Old `source/public/client/` stays untouched. | Both clients can run side by side, and merging `master` never conflicts on old client files. |
| **Keep the old file and function layout 1:1 at first.** Port, don't redesign. | Upstream keeps changing the old client (mostly melkorium, about 200 commits a month). A change in `client/weaponManager.js` maps straight onto `client-ts/weaponManager.ts`. Redesign after the switch-over. |
| **Switch between old and new client per page.** | Play-test on real games with the old client one click away. |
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

- **The switch:** `game.php` and `gamelobby.php` load either the old bundles or the `client-ts` bundle. The choice comes from a URL parameter (`?client=ts`), a cookie or a player setting. The two pages can be switched on separately. No page ever mixes old and new code.
- **The lobby and game TS bundles** can be separate Vite entries or one shared entry. Decide in Phase 0.
- **Globals during the port:** the TS code uses real modules internally. Only things that PHP inline scripts or HTML attributes reach for get set on `window`, through one explicit entry file. Audit `game.php` and `gamelobby.php` for inline JS that calls client globals.
- **System factory:** replace `window[name]` with an explicit registry, e.g. `registerSystem('LaserCannon', LaserCannon)`. Drop the 660 empty classes. An unknown `phpclass` falls back to the nearest parent class that has real behaviour. The fallback needs the class chain, from the server's JSON or a generated map; decide in Phase 3.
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
- [ ] Install Node (LTS ≥ 20.19 or 22.12; README says last checked on Node 24) and Yarn 1 on the host. Confirm `yarn build` reproduces the committed bundles.
- [ ] Add `typescript` and `tsconfig.json` (strict, `noEmit`; Vite compiles, `tsc` only checks types). Add a `yarn typecheck` script.
- [ ] Add Vitest and jsdom. Add a `yarn test` script.
- [ ] Add a `client-ts` Vite build (entry or entries, output location, whether built output is committed like the existing bundles).
- [ ] Add the switch to `game.php` and `gamelobby.php`. Get an empty TS client loading behind it.

### Phase 1: Test setup
- [ ] Export fixtures from recorded replays (client game data per player, turn and phase, plus lobby data).
- [ ] Build a harness that loads `game.legacy.bundle.js` and `gamelobby.legacy.bundle.js` (unminified, `FV_NO_MINIFY=1`) in jsdom.
- [ ] Write the first comparison test, e.g. hit chance (`weaponManager.calculateHitChange`) on old code only, to prove the harness works.

### Phase 2: Shared types
- [ ] Types for globals: `gamedata`, `shipManager`, `weaponManager`, `mathlib`, jQuery, `THREE`.
- [ ] Types for server JSON: game data, ship (static blueprint and live), system, weapon, fire order, EW, movement. Consider generating them from the PHP classes later.

### Phase 3: Gameplay logic
- [ ] Leaf files first: `mathlib`, `helper`, `lib/HexagonMath`, `lib/coordinateConverter`.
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

## 6. Upstream sync log

Record each sync with `master`: the upstream commit merged up to, and which old-client changes were ported.

| Date | Synced to `master` commit | Old-client changes ported |
|---|---|---|
| 2026-11-27 | `72ea66069` (branch point) | — |

---

## 7. Open questions
- Talk with the other contributors (melkorium and others): are they OK with a `client-ts/` folder, merging early with the switch off, and the system-registry convention for new weapons?
- How the switch is stored: URL parameter, cookie or player setting.
- One Vite entry for game and lobby, or two.
- Whether to commit built `client-ts` bundles the way the existing ones are committed.
- Where the class chain for the system-factory fallback comes from: server JSON or a generated map.

---

## Environment notes
- Docker: `docker compose up -d --build` from the repo root. The app is at http://localhost. The DB is MariaDB on `localhost:3306`, user `root` / `fieryvoid`, database `B5CGM`.
- Docker Desktop's CLI is in `~/.docker/bin`. It was added to `~/.zshrc` on 2026-11-27.
- Node, Yarn and Homebrew were not installed on the host as of 2026-11-27.
