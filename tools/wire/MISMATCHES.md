# Wire contract mismatches (2026-12-18)

Where the server's JSON (as sent, JSON_NUMERIC_CHECK included) does not match the client's TS types
(source/public/client-ts/types). Made by `yarn test:wire --report` (tests/wire/README.md); all in tests/wire/baseline.json.
Corpus: 17 recorded games (544 steps, 362 full gamedata replies), every ship class through the gamedata suite's fresh
and damaged games (2,737 classes), every lobby blueprint (2,740).

History: 62 groups / 217,351 mismatches at the first run (25c641476); 3 groups / 12 after the hand-typing batch.

Classes: **A** the TS type is wrong or too narrow; **B** server inconsistency (null vs number, list vs map);
**D** a likely real bug. Sources: g = games, c = class gamedata, b = blueprints.

| # | count | path | got | class | src | origin / note |
|---|---:|---|---|---|---|---|
| 1 | 7 | ship.movement[].requiredThrust | int 0 | **D** | g | An OSAT's turn, as the legacy page posted it (`requiredThrust = 0`) and the AI still does (ai/ShipMover.php rows(), `osatTurn`: "as the page posts it"). The TS client posts `[]` since ts-client-fixes. Fix: ShipMover posts `[]` too (changes AI tapes: re-record). |
| 2 | 3 | system.id | null | **D** | b | BrixadiiGunSat (Rivex): the RammingAttack is added AFTER `$this->addSystem($fighter)`, which numbers the craft's systems, so it gets no id. Moving the line up (as Shuttle.php does) fixes it; it changes the classes + gamedata snapshots (data.ID null -> 4, and the damaged game stops throwing): re-record when fixed. DalithornMicrosat(Refit) has the same order but does not load at all. |
| 3 | 2 | ship.movement[].assignedThrust | object | B | g | sparse thruster-id-keyed array (`{15:4,...}`); typed `Array<number \| null>` with a TYPE-ODDITY. Typing it list-or-map costs ~27 client errors (movement.ts indexes it as an array): left. |

## Typed as the wire is (no longer mismatches)

- Nullable: `turnsloaded` (null until loaded), `boostEfficiency`, `DamageEntry.damageclass`, `startArc`/`endArc`,
  `minDamage`/`maxDamage`, `maxVariableShots`, ship `pivotcost`/`rollcost`; `FireOrder.hitmod` optional. Readers
  use `nullAsZero` (serverNumbers.ts): null as 0, as JS arithmetic read it; undefined left alone.
- Blueprints are checked as `WireBlueprint` (team null, iniative "N/A", unmodifiedIniative null: ShipBlueprint).
- `systemEnhancementSwapPreviews.templates`: `Partial<ShipSystemData>` (a blueprint system).
- Every firing-mode `*Array`, `specAllocatedCount`, `start/endArcArray`, `hitChart`, `structures`: `PhpMap` (a list
  when keyed 0..n). `gamedata.rules`: `PhpObject<GameRules>` (`[]` when empty).

## B: nulls the server should not send (typed nullable for now)

- `minDamage`/`maxDamage` on jump engines (a Weapon subclass with no damage), 830 each.
- `startArc`/`endArc` on systems without an arc (bulkheads, structure) and on fighter craft, 934 + 397 each.
- `boostEfficiency` on non-boostable systems (~50k).
- `maxVariableShots` on ballistic torpedoes and the like (76).
- `pivotcost`/`rollcost` on bases and OSATs (~107).
- (`turnsloaded` null before loading and `damageclass` null are meaningful, not noise.)

## C: JSON_NUMERIC_CHECK

No group. With JSON_NUMERIC_CHECK every numeric string goes out as a number, so the server's int|string mixes are
invisible on the wire: the client always gets the number. The flag would turn a numeric string meant as text into a
number (a ship named "123").

## Not covered

- The lobby reply (gamelobby.ts `LobbyServerData`, Manager::getGameLobbyData) and the small replies ({}, error,
  last_update, chatIds) are not checked; the game in LOBBY (game990012-buying) is checked as gamedata.
- Missing-field checks on merged ships/systems (blueprint + server half) would need the merge (Ship constructor,
  SystemFactory) in the checker.
