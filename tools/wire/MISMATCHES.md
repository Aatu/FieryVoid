# Wire contract mismatches (2026-12-18, base 2b22fa05e)

Where the server's JSON (as sent, JSON_NUMERIC_CHECK included) does not match the client's TS types
(source/public/client-ts/types). Made by `yarn test:wire --report` (tests/wire/README.md); 62 groups, 217,351
mismatches, all in tests/wire/baseline.json. Corpus: 17 recorded games (544 steps, 362 full gamedata replies), every
ship class through the gamedata suite's fresh and damaged games (2,737 classes), every lobby blueprint (2,740).

Classes: **A** the TS type is wrong or too narrow (the server really sends it and the client copes);
**B** server inconsistency (null vs number, `[]` vs `{}`, list vs map); **C** JSON_NUMERIC_CHECK artefact;
**D** a likely real bug. Sources: g = games, c = class gamedata, b = blueprints.

Counts: A 44 groups (91,372 mismatches; 27 of the groups are the Kirishiac `templates`), B 16 groups (125,969), C 0, D 2 groups (10).
Missing fields are only checked where a whole object is sent (gamedata root, slots, entries); ships and
systems are halves (blueprint + compacted server JSON), so only the type of a field that is sent is checked.

| # | count | path | got | class | src | PHP origin / note |
|---|---:|---|---|---|---|---|
| 1 | 69,321 | system.turnsloaded | null | B | c,b | `Weapon::$turnsloaded = null` (weapons/Weapon.php:77) until loaded; stripForJson copies it (:483). Type: `number \| null` |
| 2 | 49,994 | system.boostEfficiency | null | A | b | null on non-boostable systems; the type's own TYPE-ODDITY says so but types it `number \| string` |
| 3 | 27,113 | system.damage[].damageclass | null | A | c | `DamageEntry::$damageclass` is `?string = null` (BaseClasses.php:285) |
| 4 | 23,812 | system.animationColorArray | `[]` | B | b | empty PHP array; typed `Record`, should be `PhpMap` (or the compactor should drop it) |
| 5 | 22,676 | system.animationArray | `[]` | B | b | as 4 |
| 6 | 5,616 | gamedata.rules | `[]` | B | g,c | empty rules array (TYPE-ODDITY in types/gamedata.ts); a game with rules sends an object |
| 7 | 2,740 ×3 | ship.team / iniative / unmodifiedIniative | null / "N/A" / null | A | b | the blueprint half; ShipBlueprint (model/ship.ts) has these, the check uses ShipData for blueprints |
| 8 | 2,080 | ship.hitChart | array | B | b | keyed by location 0..n, so json_encode makes a list; typed PhpMap (object). Client indexes it, works |
| 9 | 1,102 | ship.structures | array | B | b | as 8 (a one-section ship: `[24]`) |
| 10 | 934 ×2 (+397 ×2 craft) | system.startArc / endArc, craft.startArc / endArc | null | A | b | systems without an arc (Bulkhead, structure, craft); type `number` |
| 11 | 830 ×2 | system.maxDamage / minDamage | null | A | c,b | non-weapon systems that still carry the field (jumpEngine) |
| 12 | 794 | system.fireOrders[].hitmod | missing | A | g | FireOrder (BaseClasses.php:330) has no hitmod; only client-built orders carry it. Ballistic and ramming orders from the server never do. Type: optional |
| 13 | 397 | craft.boostEfficiency | null | A | b | as 2 |
| 14 | 270 ×2 | system.maxDamageArray / minDamageArray | `[]` | B | b | as 4 |
| 15 | 198 ×4 | system.dmgEquationArray / maxXArray / rngNoPenaltyArray / rngNormalPenaltyArray | `[]` | B | b | as 4 |
| 16 | 107 / 106 | ship.pivotcost / rollcost | null | A | b | bases and OSATs; type `number` |
| 17 | 76 | system.maxVariableShots | null | A | c | ballistic torpedoes etc.; type `number` |
| 18 | 14 | system.specAllocatedCount | `[]` | B | b | as 4 (HyachSpecialists) |
| 19 | 27 groups, 7-9 each | ship.systemEnhancementSwapPreviews.templates.*.(26 fields) | missing / null | A | b | Kirishiac: templates typed as full ShipSystem; the server sends compacted systems |
| 20 | 7 | ship.movement[].requiredThrust | int 0 | **D** | g | ShipPayload.php:75 `$move["requiredThrust"] ?? 0`: a posted move without it is stored as int 0, not the 5-slot array (BaseClasses.php:194 default). Client reads `requiredThrust[i]` on 0 = undefined |
| 21 | 7 ×2 | system.startArcArray / endArcArray | object | B | b | keyed from 1 (`{1:330,2:345}`), so an object; typed array |
| 22 | 3 | system.id | null | **D** | b | BrixadiiGunSat's Rivex craft: RammingAttack without an id in the blueprint |
| 23 | 2 | ship.movement[].assignedThrust | object | B | g | sparse array keyed by thruster id (`{15:4,...}`); type admits it in a TYPE-ODDITY comment, says array. Same ShipPayload.php:76 `?? 0` path as 20 |

## C: JSON_NUMERIC_CHECK

No group. With JSON_NUMERIC_CHECK every numeric string goes out as a number, so the server's int|string mixes are
invisible on the wire: the client always gets the number. Nothing typed `string` arrived as a number in this corpus
(no numeric ship names, notes or ids-as-strings), but the flag would turn one into a number (a ship named "123").

## int|string unions

The B list maps to **0** server int|string unions: none survives JSON_NUMERIC_CHECK. The B list is about null vs
number (1, and the A nulls 2/3/10/11/16/17, which are the same server habit of `= null` defaults) and empty-array /
list-vs-map shapes (4-6, 8, 9, 14, 15, 18, 21, 23).

## Not covered

- The lobby reply (gamelobby.ts `LobbyServerData`, Manager::getGameLobbyData) and the small replies ({}, error,
  last_update, chatIds) are not checked; the game in LOBBY (game990012-buying) is checked as gamedata.
- Missing-field checks on merged ships/systems (blueprint + server half) would need the merge (Ship constructor,
  SystemFactory) in the checker.
