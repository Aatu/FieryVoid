# Ship variants: editing ship mechanics in the ship editor

Status: planning (2026-12-14). Branch `server-shipeditor`, based on `3d-renderer` (the ship editor exists only there).

## Goal

Selected trusted players can make their own versions ("variants") of ships in the ship editor and playtest
them. Admins can promote a variant to official. A variant changes **which systems a ship has** and
**ship-level values**: add or remove systems, change a system's constructor arguments (armour, health,
power, arcs, output, ...), defence profiles, movement costs, hit chart, points. It never changes a
system class's inner rules (a Light Pulse still does 8 damage). Coverage need not be complete:
systems and ships that are hard to express are locked.

## Decided approach

- **A variant is a list of changes over its PHP class**, stored in the database:

  ```
  { base: "Gkarith",
    ship:   { forwardDefense: 14, hitChart: {...}, pointCost: 520 },
    remove: [12],
    change: { 9: { args: [2, 4, 2, 240, 60] } },
    add:    [ { id: 500, location: 1, class: "LightPulse", args: [2, 4, 2, 270, 90] } ] }
  ```

- **Applied while the PHP constructor runs**, through a hook in `addSystem(id, system, loc)`: a removed
  id is skipped (nothing is registered, so there is nothing to undo), a changed id is rebuilt as
  `new $class(...$args)` before it is registered, added systems are appended after the constructor
  with ids that only ever grow and are never reused, and ship values are set after the constructor.
  Game load (enhancements, damage, power, ...) and `onConstructed` then run exactly as today.
- **Override operations, each explicit about ids** (a wrong id is an error, never a silent overwrite):

  | op | id must | effect |
  |---|---|---|
  | `remove: [id]` | exist in the base | system not added |
  | `change: {id: {args}}` | exist in the base | same class, new constructor arguments |
  | `replace: {id: {class, args, location?}}` | exist in the base | another system under the same id (keeps its 3D position); location kept unless given |
  | `add: [{id, class, args, location}]` | be new: not in the base, not in the variant range used before | appended after the constructor |

  Also errors: two operations on one id (`remove` + `replace`, `change` + `replace`, ...), an `add` id
  equal to a removed one (use `replace`), and any operation on a locked system.
- **Variant-added ids get their own range, 500-999** (below the sub-weapon ids at 1000+). Base classes
  use 0-499. Official PHP ships are not frozen, so if `add` used the next free id, melkorium adding a
  system to the base class later would collide with it and break every game using the variant. Ids are
  never reused within a variant's versions, so a removed added system's id stays retired.
- **When the base class changes under a variant** (an upstream edit): a `remove` of an id the base no
  longer has is ignored (already gone); a `change` or `replace` of a missing id, or a missing class, is
  an error. The editor checks every variant against the current classes, and lists broken variants so
  their owners can fix them; a broken variant cannot be bought.
- **All checks run when saving** (the editor shows them) and again when building. A build-time error
  should therefore only come from an upstream change.
- **Locked systems**: anything not buildable from its constructor arguments alone (ammo magazines and
  their racks, Shadow bio-drives and bio-thrusters, diffusers and tendrils, Star Trek impulse drives and
  nacelles, projections and projectors). They stay as the class built them. A section's **Structure** may
  be changed (armour and boxes: `CHANGE_ONLY_CLASSES`) but not removed, replaced or added: the game takes
  each section's first Structure as its own, and the primary one brings the Ramming Attack. An outer
  Structure (`createAsOuter`) does not rebuild from its arguments, so it stays locked (2026-12-14).
- **Versions**: every save is a new immutable version. A game records the variant version each ship was
  bought with, so a running game never changes when the variant is edited.
- **Official PHP ships are not frozen** (accepted): an upstream edit of a PHP class still reaches running
  games, as today. Stable ids make that safer.
- **Access**: a per-account permission to make variants, and an admin-only permission to promote. The
  server validates every definition (class allow-list, argument counts and ranges, hit chart names).
- **Fighters later**: a flight's craft are built by `populate()`; variants of flights come after ships.

## Steps

1. **Explicit system ids** (this document, below).
2. **Gaps in the ids** - **done (2026-12-14)**. `addSystem` takes any rising id (gaps allowed; rising
   so that the server's order, the order of adding, is the client's order, ascending integer keys).
   The wire format did NOT need to change: with a gap the systems reach the client as an id-keyed JSON
   object, which the client already handled for flights (craft ids start at 1), and its model keeps
   them in an Array keyed by id (`systems[system.id]`). The server reads posted systems by key
   (`ShipPayload`, the holes `JSON.stringify` writes as null are skipped) and found no positional code.
   On the client, the loops that would meet a hole as `undefined` were fixed: 24 `for...of` over
   `getSystemArray()` in `lobbyEnhancements.ts` now use `systemList()` (the array itself when it has no
   holes, else a copy without them), and 29 counted loops `for (i < getSystemArray(x).length)` skip
   `getSystemAt(x, i) === undefined`. `.forEach`/`.filter`/`.some`/`.find` and `for...in` skip holes by
   themselves. Tests: `tests/server/systemIdGaps.php` (construction, id rules, gamedata and lobby JSON,
   a posted ship with nulls) and `tests/client/systemIdGaps.test.ts`; one recording changed
   (`movement.thrust`: an OSAT fixture with a hole no longer throws in the turn-delay check).
3. **The `addSystem` hook and variant builder** - **done (2026-12-14)**. `ShipVariant::build($def,
   ...constructor args)` (`source/server/model/ships/ShipVariant.php`) constructs the base class with
   `ShipVariant::$building` set; `BaseShip::addSystem` passes each class system to `onAddSystem()`,
   which leaves it out, rebuilds it (`change`) or swaps it (`replace`). After the constructor: added
   systems go in through `BaseShip::addVariantSystem` (500-999, rising), then the ship values.
   `ShipVariant::check($def)` returns every problem; `build()` throws `ShipVariantException` with all
   of them. Checked: the definition's form (keys, types, id ranges, one operation per id, rising
   `add` ids), system classes (a `ShipSystem`, not abstract, not locked, argument count from the
   constructor), plain argument values, the ship-value allow-list and kinds, hull locations, and the
   hit chart (an entry naming no system is refused unless the PHP ship has the same broken entry).
   **Locks**: a class list (`LOCKED_CLASSES`: Structure, Ramming Attack, magazines, tendrils, bio
   drives, Trek drives/nacelles/shield projectors, fighters), plus two checks of what the class code
   does after adding a system: it changes it (state hash at add vs at the end), or the ship or another
   system links to it. Over all ships: 57,816 class systems, 10,607 locked by class, 1,460 by a link
   (mostly missile/railgun racks and their magazines, Trek warp drives, Kirishiac orbitals), none by a
   change after adding. **Not detected yet**: values the class sets on a system before adding it -
   needs the constructor arguments from the ship file (step 5, which needs them for the editor anyway).
   Tests: `tests/server/shipVariants.php` (each operation on the G'Karith, 31 refusals, the lock checks
   on a test class; mutation-checked), and with `--all` every one of the 2,371 non-flight ship
   classes: an empty variant builds a ship whose whole state equals the PHP ship's. The ship state
   helpers moved to `scripts/shipids/shipState.php` (snapshot output unchanged).
4. **Variant tables, versions, permissions, game snapshot** (tac_ship stores the variant version id).
5. **Editor**, in three batches:
   - **5a, server - done (2026-12-14).** While a variant is built, `ShipSystem::__construct` hands each new
     system to `ShipVariant::onNewSystem()`, which records the arguments of the outermost constructor
     call (the `new Class(...)`) from the backtrace. A `change`/`replace` of a system that
     `new Class(...those arguments)` does not rebuild exactly is refused: the class set values on it
     before adding it (this closes the step-3 gap). Its label (`displayName`, "Cargo Bay A") does not
     count and a `change` keeps it (`KEPT_ON_CHANGE`). `ShipVariant::describe($class)` is the editor's
     view: ship values, hull locations, and every system with its arguments, its constructor's parameter
     names and defaults, and why it is locked (null if free). It mounts each system as if changed to its
     own arguments, so the result matches what a real `change` would say. `ShipVariant::systemClasses()`
     lists the classes the editor offers to add (811: not locked, not abstract, not a family's base such
     as `Weapon`), cached in APCu per deploy. Over all ships: of 57,816 class systems, 43,944 are
     editable. Locked: 10,607 by class, 2,043 because the class sets values beyond the arguments
     (reactor/engine fluctuations, external hangars, legacy jump engines, boost rules, ...), 1,060
     because the arguments are not plain values (ammo racks take their magazine), and 162 by links.
     Endpoint `source/public/shipVariantEdit.php` (POST JSON) → `Manager::shipVariantEditorRequest`
     → `ShipVariantStore::editorRequest`: `describe`, `classes`, `check` (problems plus the ship as
     the pool would list it), `mine`, `create`, `save`; all need the right to make variants. The base class
     `FighterFlight` itself is now refused as a base too. Tests: `tests/server/shipVariants.php`
     (describe, the new lock, the kept label; mutation-checked) and `tests/server/shipVariantStore.php`
     (the editor requests).
   - **5b, client - done (2026-12-14).** The Ship variant panel (`#seVariant`): a "Ship variant" button in
     the model panel, shown only to players allowed to make variants (`window.editorCanMakeVariants`,
     `Manager::canMakeVariants`). For the shown class it lists the ship values and every system by hull
     location, with a field per constructor parameter (labelled by the parameter's name). Locked systems
     are dimmed, with the reason as a tooltip. Per system: Remove / Undo / Replace… (a searchable list of
     the server's system classes); "Add a system at <location>". Check shows the server's problems; Save
     makes a new variant (it needs a name) or a new version of the variant picked in the list of the
     player's variants of this class. `editor/variantModel.ts` is the draft: edits over the described
     class, and the minimal definition they make (back to the class's own = nothing written; the hit
     chart of a loaded definition is carried over as it is). `editor/variantPanel.ts` is the DOM and
     requests. Tests: `tests/client/variantEditor.test.ts` (the draft, and the panel driven through its
     DOM against a fake server; mutation-checked). **Not checked in a browser**: the local site serves
     the main checkout. Not yet: a 3D/ship-window preview of the draft (the check reply carries the
     built ship as `blueprint`, unused so far).
   - **5c - done (2026-12-14).** **Hit chart**: the panel lists each location's rows (highest roll, name),
     to rename, drop, add ("+ row") or reset to the class's chart. The name fields offer the names that
     resolve there in the draft: Structure, Primary off the primary section, the systems there by
     displayName/hitChartName (replaced and added ones by their class's names, which "classes" now
     returns as `names`). A warning lists entries that name nothing there, except the class's own broken
     entries (the server's rule) and `loc:name`/`TAG:` entries. `VariantDraft.chart/setChart/resetChart/
     chartNames/chartWarnings`; a chart set back to the class's is not written. **Broken variants**:
     `ShipVariantStore::recheck()` checks a variant's latest version against today's classes and records
     the problems in `ship_variant.broken` (null = fine). The editor's "mine" rechecks every variant it
     lists and returns `problems`; a broken one is marked in the panel's list, and picking it shows the
     problems to fix. Saving a version that passes clears the flag. After a deploy that changes classes,
     run `scripts/shipvariants/checkShipVariants.php` (all variants; exit 1 if any is broken; env
     FV_DB_* for local Docker). The lobby already leaves broken variants out. Tests:
     `tests/client/variantEditor.test.ts`, `tests/server/shipVariantStore.php` (mutation-checked).
     **Not checked in a browser** (the local site serves the main checkout).
   - **Full-screen editor (2026-12-14, user request).** The Ship variant panel fills the screen
     (`body.se-variant-mode` hides the 3D view and the other panels; Escape or the top-left ✕ closes it).
     Left: "My variants", every variant of the player's of any class; picking one of another class
     describes that class first. "My ship variants" in the editor's main panel opens it with no ship
     picked. Middle: the form. Right: the lobby's ship window, docked there, showing the draft as the
     server builds it: rechecked 0.4 s after any change (the `check` reply's `blueprint` → `new Ship`),
     the last good ship kept while the draft has problems. A system clicked in the ship window marks and
     scrolls to its row in the form (`selectSystems().onPick` → `selectSystem(id)`).

---

# Step 4: database schema (agreed 2026-12-14)

**4a done (2026-12-14)**: `db/shipVariants.sql` (and `db/emptyDatabase.sql`); `ShipVariantStore` (create,
save: permission or admin, owner only, `ShipVariant::check`, same definition = no new version, retired
`add` ids, 64 KB / 50 variants / 500 versions); `DBManager` reads (`getShipVariantVersions`,
`...ForGame`, `...ByShip`, `getShipVariant`, ...) and inserts versions only. Games build a ship with
`variantversionid` through `ShipVariant::construct` (getTacShips, getShipByIdFromDB; a missing version
or one of another class is an error). Posted orders (`Manager::getShipsFromJSON` with the game id) and
the CPU player's (`AIOrderBuilder::build`, from the loaded gamedata) rebuild a variant ship from the
version the GAME stores, never from the post. `stripForJson` sends `variantVersionId`. Test:
`tests/server/shipVariantStore.php` (local database; makes and deletes its own rows; mutation-checked).
**4b (server) done (2026-12-14)**: while a game is in its LOBBY a posted ship may name `variantVersionId`;
`Manager::buyableVariantVersion` allows the latest version of a variant owned by the buyer or the game
creator (not deleted or broken, same base class), else the whole post is refused with the player's
message; outside the lobby the claim is ignored. The CPU slot's fleet is bought as the creator.
`submitShip` writes `variantversionid`; fleet pricing already uses the built ship's `pointCost`. Saved
fleets store the version and load it as saved; buying refuses an old version ("changed since this
version") - the placeholder rule. `shipVariants.php?gameid=` (`Manager::getShipVariantBlueprints`):
`buyable` = the player's buy list filed under the pool faction "Ship Variants", `inGame` = the game's
variant ships' data under their base faction, every blueprint keyed `Class#versionId`
(`ShipVariantStore::blueprintKey`) and naming `variantVersionId`, `variantName`, `variantOwner`.
Fixed in passing: BuyingGamePhase's mine copies re-keyed their systems 0..n (now by id).
**4c (client) done (2026-12-14)**: the pages carry the variant data (no extra request): `gamelobby.php` sets
`window.variantBlueprints` and lists the pool as a faction when the player has anything to buy;
`game.php`, only when the game has a variant ship, merges the game's variant data into `window.staticShips`.
`model/shipVariants.ts`: `blueprintKey()` = `phpclass` or `phpclass#versionId`. The Ship constructor and the
game's blueprint fetch look ships up by it; in the lobby it is the "store type" of every Store row,
`getShipByType`, `getShip` and the buy dialog, so two variants of a class stay apart (the pool's ships load
on demand for a loaded fleet). `ajaxInterface.getShipsForFaction(pool)` answers from the page; a purchase
and a saved fleet post `variantVersionId`. A Store row names the variant's owner. Test:
`tests/client/shipVariants.test.ts` (mutation-checked). Not checked in a browser: the local site serves the
main checkout. Known gaps: `systems.ts`/`fleetList.ts` look up spawnable fighters and hangar contents by
phpclass (variants are ships, not flights, so unaffected); a variant in the pool takes the pool as its faction
in the lobby, so faction-based lobby rules (officers, faction picks) treat it as "Ship Variants" - the server
judges it by its base faction.

**Scope (decided 2026-12-14)**: a player's own variants, and the game creator's. When player A creates a
game and B joins, A can buy A's variants, and B can buy B's own and A's; the opponent sees and fights
them like any ship. (The game creator is `tac_game.creator`.) Promoting to official, sharing
with other players and publishing are left out for now (to be designed later; the tables leave room).

Nothing here is applied yet. Migration file when agreed: `db/shipVariants.sql` (plus the same tables in
`db/emptyDatabase.sql`), InnoDB, utf8mb4.

## What exists

- `player.accesslevel`: 1 by default, 5 = admin (`changeUser.php`), kept in `$_SESSION["access"]`. No
  other permission system.
- Games build ships from `tac_ship.phpclass` (`DBManager` getShips/getTacShips: `new $phpclass(...)`),
  saved fleets from `tac_saved_ship.phpclass`, posted fleets through `ShipPayload::buildShip` /
  `Manager::getSavedShipsFromJSON`.
- The client takes each ship's static data (systems' names, stats, arcs) from `staticShips[faction][phpclass]`
  (`gamedata.mergeStaticShips`, the generated `static/json` bundles).

## Tables

```sql
-- A variant: its identity and owner. Never deleted (games keep using its versions); "deleted" only
-- hides it from the owner's list and the lobby.
CREATE TABLE `ship_variant` (
  `id`                  int(11)      NOT NULL AUTO_INCREMENT,
  `base_class`          varchar(45)  NOT NULL,           -- the PHP class, as in tac_ship.phpclass
  `name`                varchar(100) NOT NULL,           -- shown in the lobby: "G'Karith Refit"
  `owner_id`            int(11)      NOT NULL,           -- player.id
  `latest_version_id`   int(11)      DEFAULT NULL,       -- what the owner buys and edits
  `broken`              varchar(500) DEFAULT NULL,       -- the latest check's errors after a base class change; NULL = fine
  `deleted`             tinyint(1)   NOT NULL DEFAULT 0,
  `created_at`          datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `owner` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Every save: an immutable version. Rows are only ever inserted (no UPDATE or DELETE in the code).
CREATE TABLE `ship_variant_version` (
  `id`          int(11)      NOT NULL AUTO_INCREMENT,  -- what a game stores
  `variant_id`  int(11)      NOT NULL,
  `version_no`  int(11)      NOT NULL,                 -- 1, 2, 3... within the variant
  `definition`  mediumtext   NOT NULL,                 -- the JSON ShipVariant takes; checked before insert
  `def_hash`    char(64)     NOT NULL,                 -- sha256 of the definition: a save that changes nothing adds no version
  `created_by`  int(11)      NOT NULL,
  `created_at`  datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `note`        varchar(255) DEFAULT NULL,             -- the owner's change note
  PRIMARY KEY (`id`),
  UNIQUE KEY `variant_no` (`variant_id`, `version_no`),
  CONSTRAINT `fk_version_variant` FOREIGN KEY (`variant_id`) REFERENCES `ship_variant` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Permissions by name, so making variants does not need a new accesslevel number.
CREATE TABLE `player_permission` (
  `player_id`  int(11)     NOT NULL,
  `permission` varchar(32) NOT NULL,                  -- 'make_variants'
  `granted_by` int(11)     NOT NULL,
  `granted_at` datetime    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`player_id`, `permission`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- The game snapshot: a ship bought as a variant records the version. phpclass stays the base class, so
-- everything that reads phpclass (stats, the AI, faction checks) keeps working.
ALTER TABLE `tac_ship`       ADD COLUMN `variantversionid` int(11) DEFAULT NULL;
ALTER TABLE `tac_saved_ship` ADD COLUMN `variantversionid` int(11) DEFAULT NULL;
```

## Rules the server keeps

- **Building**: a ship row with `variantversionid` is built with `ShipVariant::build(definition, id,
  playerid, name, slot)`, otherwise `new $phpclass(...)` as today. Versions are read once per request
  (one query for all the game's version ids) and cached. The version's `base` must equal the row's
  `phpclass`.
- **Who may make**: the `make_variants` permission or accesslevel 5.
- **Who may buy**: in a game, a player may buy the latest version of their own variants and of the
  game creator's (`tac_game.creator`). The lobby offers both in one separate faction pool for variants
  (its own entry in the faction list, not under the base class's faction), marked by owner. Checked when the fleet is submitted (the posted fleet names the version id; it must be the
  latest version of a variant owned by the buyer or the creator), not trusted from the client. A
  variant marked `broken` cannot be bought. Other players see a variant only in games it was bought
  into or offered in.
- **Saved fleets**: a saved fleet keeps the version id (`tac_saved_ship.variantversionid`). What loading
  it does with an old version is NOT decided (see the open questions); until then, a saved fleet with a
  variant that is not at its latest version does not load that ship and says why.
- **Saving a version**: the definition must pass `ShipVariant::check()`; `add` ids must not reuse an id
  that an earlier version of the same variant added and a later one dropped (read from the old
  versions); limits: 64 KB per definition, 50 variants per player, 500 versions per variant.
- **Base class changes**: a script (and the editor on open) re-checks every variant's latest and
  official versions and writes `broken`. Running games are not checked: they keep their version, and
  only an error in building it (a removed class) would stop them, as for any PHP ship today.

## The client

The ship's static data comes from `staticShips[faction][phpclass]`, which for a variant is the WRONG
ship. Proposed: a variant ship's gamedata names its `variantVersionId`, and the client keys its
blueprint as `phpclass + '#' + variantVersionId`; the server sends those blueprints with the gamedata
(and the lobby fetches them for the buy list) through the existing `mergeStaticShips`. Details in step 4b.

## Open questions for the review

1. ~~Permissions~~: **decided 2026-12-14: the `player_permission` table** (not `accesslevel`).
2. **Saved fleets - DEFERRED, decide later.** A saved fleet holding an older version of a variant: the
   latest version may cost more points (or change in other ways), so the fleet may no longer fit the
   game's points or rules; but the old version is no longer what the owner offers either. Options to
   weigh then: load the saved version; load the latest and re-check points; ask the player.
3. ~~Faction~~: **decided 2026-12-14: all variants are listed in one separate faction pool** in the
   lobby (name to pick, e.g. "Ship Variants"), not under their base class's faction. The ship itself
   keeps its base class's `faction` value, so faction-based rules (officers, faction checks) work as for
   the base ship. Later: promoting a ship from that pool into a real faction.

Later (out of scope now): promotion to official, sharing with other players, publishing.

---

# Step 1: explicit system ids

**Status: done (2026-12-14), branch `server-shipeditor`.** Results at the end of this section.

## Outcome

Every system a ship class adds names its id: `$this->addFrontSystem(7, new LightPulse(2, 4, 2, 270, 90));`.
Every id is **exactly the id the system has today**, so stored games, saved fleets and `ships.json`
system positions are untouched. Proven by a before/after snapshot of every ship class, and by the
replay harness.

Behaviour does not change in this step: `addSystem` still requires the id to equal the next position.
That check is relaxed in step 2, once gaps are safe.

## Scope

In scope: every `$this->add*System(...)` / `$this->addSystem(...)` call that adds a **top-level system of
a ship** (not a flight). That is the ship class files under `source/server/model/ships/<faction>/` and
the framework classes in `ShipClasses.php`.

Out of scope, unchanged:
- **Fighter flights**: `FighterFlight::addSystem` gives craft and their systems ids from `$autoid`
  (craft, then its systems, then the next craft). `$fighter->addFrontSystem(...)` calls in `populate()`
  stay as they are. Decision for later: explicit ids for craft templates when flights get variants.
- **Sub-weapon ids** of duo/dual weapons and missile racks (`1000 + id*10 + i`, `dualWeapon.php`,
  `duoWeapon.php`, `missile.php`): derived from the parent id, so they follow automatically. A new
  guard: top-level ids must stay below 1000 so they cannot collide with these; class code uses 0-499, variants 500-999.
- **Mounted/orbital systems** (`addMountedSystem`, `addOrbitalSystem`, `addTendril`, `addThruster`,
  `addProjector`): links between systems, not ids.
- **Post-constructor systems**: `addEnhancementSystem` (Extra Tendrils) takes the next free id
  (`nextSystemId()`, today the same as the next position). `replaceEnhancementSystem` keeps the id it
  replaces.

## New API (ShipClasses.php)

```php
protected function addSystem($id, $system, $loc)          // was ($system, $loc)
protected function addFrontSystem($id, $system)           // same for Aft, Primary, Left, Right,
                                                          // LeftFront, LeftAft, RightFront, RightAft
public function addEnhancementSystem($system, $loc)       // unchanged: uses nextSystemId()
protected function nextSystemId()                         // max id + 1 (0 when empty)
```

`addSystem` checks, and throws on failure (a ship that throws is caught by checkShipData's `construct`):
- `$id` is an int, `0 <= $id < 500` (500-999 are for variants), not already used on this ship;
- **step 1 only**: `$id === sizeof($this->systems)` (positional, so behaviour is identical).

**Transition form**, for upstream work written the old way (melkorium's branch, new ships):
`addFrontSystem($system)` with an object as the first argument still works, takes `nextSystemId()` and
is reported by checkShipData (new check `implicitid`, a warning with a baseline). It can be removed once
no ship file uses it.

### Automatic Ramming Attack

`addPrimarySystem` adds a `RammingAttack` just before the first primary `Structure` when the ship has
none. Today it takes the position before the Structure, so its id is the Structure's id minus 1. Keep it
automatic: it takes `Structure id - 1`, and `addSystem` throws if that id is taken. No ship file changes
for it. (Alternative considered: write it into every ship file explicitly. Rejected: ~2,000 extra lines,
and the osat/base `autoFireOnly` rule would have to be repeated in each.)

## Tools

All PHP runs in the Docker container (`docker exec -w /usr/src/current <php container> php ...`), like
checkShipData.php.

### A. Snapshot: `scripts/shipids/snapshotShipIds.php`

Builds every ship class the game can load (`shipClassList.php`: the BaseShip classes in the autoloader's
class map, 2,888 - wider than checkShipData's file-name list, which misses e.g. `LacannaReeva` in
`lacannaReev.php`; flights included, so their ids are checked too) and writes one JSON file, sorted by class, of:

```
{ "Gkarith": { "0": { "class": "Reactor", "loc": 0, "name": "reactor", "displayName": "...",
                      "armour": 6, "maxhealth": 18, "powerReq": 0, "output": 0,
                      "startArc": 0, "endArc": 360, "sub": [ids of sub-weapons] }, ... } }
```

plus a hash of each system's full normalised state (`get_object_vars`, object references replaced by
the referenced system's id or class name), so any change anywhere shows up. `--out=FILE`. Run before
the rewrite (`before.json`), after it (`after.json`), and diff: they must be identical.

### B. Call-site recorder: `scripts/shipids/recordCallSites.php`

Builds every ship class with a temporary recording hook in `addSystem` (enabled by a static flag, off in
normal runs): for each call it records the assigned id and the **file and line** of the ship-file call
(`debug_backtrace`, the first frame outside ShipClasses.php). Output per call site:
`file:line -> {classes that ran it, ids it produced}`.

It flags for manual handling:
- **a line that produced more than one id** in one class (a loop: the starbase section loops, e.g.
  `EA/orionAM.php` adds each section's `$systems` with `$this->addSystem($system, $loc)`);
- **a line that produced different ids in different classes** (a constructor shared through inheritance,
  44 classes extend a concrete ship, e.g. `MineClass`, `VorlonCapitalShip`, `MicroSAT`, `VreeHCV`);
- **a line with more than one add call**;
- **an add call that never ran** (dead code or a class that fails to build): left untouched and listed.

### C. Rewriter: `scripts/shipids/insertIds.php`

For each unflagged call site, inserts the id as the first argument on that line:
`$this->addFrontSystem(new X(...))` -> `$this->addFrontSystem(7, new X(...))`. Plain text insertion
after the first `add...System(` on the line, so formatting and comments stay. It refuses a file whose
contents changed since the recording (hash check), so it is run on a clean tree only.

Flagged sites are fixed by hand. For loops, the loop computes the id and the code says so, e.g.
`$this->addSystem($firstId + $i, $system, $loc)`, with the expression checked by the snapshot. For
shared constructors, the parent passes ids that do not depend on the subclass, or the subclass adds
its own systems after the parent's.

## Order of work

1. Add `nextSystemId()` and the new signatures, accepting both forms (object first = transition form),
   with the positional check. Update the 4 framework sets of `addLeftFront...` etc. Nothing else changes
   yet. Run checkShipData and the replay harness: no change.
2. Write the snapshot tool; record `before.json` on the unmodified tree.
3. Write the recorder; produce the call-site list and the flagged list. Review the flagged list (expected:
   starbase/section loops, shared constructors, a handful of odd files).
4. Run the rewriter. Fix the flagged sites by hand.
5. `after.json`, diff against `before.json`: must be identical. checkShipData: no new findings except
   `implicitid` entries for anything intentionally left in the transition form (expected: none).
6. Replay harness: no change.
7. Mutation check of the tools: change one id in one ship file by hand and confirm the snapshot diff and
   the positional check both catch it; then revert.
8. Add the `implicitid` check to checkShipData; update the `ids` check's description.

## Results (2026-12-14)

- Batch A (`3be82c375`): new signatures, transition form, positional check, `BaseShip::$systemLog`.
  `smallBase.php` used named arguments (`addFrontSystem(system: $cargoBay)`), made positional.
- Batch B (`d3e729f54`): the tools, in `scripts/shipids/` (one-off migration tools, not tests).
- Batch C (`82bbbd121`): 53,539 calls in 2,336 files. 37 loops (starbase sections, Tyllz's shredders)
  count from `$systemId = F;` set before the loop. No shared-constructor or indirect cases.
  Not touched: flights, and 8 files the autoloader never loads (their class name is mapped to another
  file: `CylonBasestar_old`, `ChoukaRaiderHeresy_old`, `ChoukaRaiderOathbreaker_old`, `Altarus_old`,
  `Balvarus_old`, `layoutTest`, `kirishiacLordship_old`, `kirishiacWarrior_old`).
- Checks: snapshot of all 2,888 classes identical to the base commit; 0 of 57,816 additions without
  an id; checkShipData unchanged (its one error, the `setting` check failing to read the retired legacy
  `gamelobby.js`, was there before); replay harness 215/215 on the local games; the static ship JSON
  of all 92 factions byte-identical.
- Mutations caught: a wrong id (`addSystem` throws), two systems swapped with positional ids
  (snapshot), a changed armour value (snapshot), a call without an id (`implicitid`).

## Batches

Sized to about 30 minutes each:
- A: API and transition form (order 1).
- B: snapshot and recorder tools (2, 3).
- C: rewrite, by faction groups if the diff is too big to review in one go (4, 5).
- D: hand-fixed sites, replay harness, mutation check, checkShipData (4-8).

## Coordination

The rewrite touches about 2,750 ship files. Merge it while melkorium's `DouglasChanges` has no ship-file
work in flight, or rebase his changes over it: thanks to the transition form his new ships keep working
without ids, and checkShipData lists them for conversion.

## Open questions

- Fighters: explicit ids for craft templates now, or when flights get variants? (Plan: later.)
- Should the transition form be removed after a deadline, or stay as a permanent convenience for
  "append at the end" (with checkShipData warning)?
