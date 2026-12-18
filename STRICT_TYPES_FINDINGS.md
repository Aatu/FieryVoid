# Strict types conversion: findings

Likely bugs, dead code and places left loosely typed (`mixed` or untyped) during the conversion of source/server to
native types with `declare(strict_types=1)`. Nothing here was fixed: the conversion keeps behaviour identical.
Progress is counted by `php scripts/untyped-count.php` (add `--files` for a per-file list).

## Batch 1

### CubeCoordinate.php
- `round()`: `$this->x % 1 === 0` is always true (`%` converts to int first, so the result is always int 0), so
  `round()` always returns `$this` unrounded. The rounding below it is dead code.
- `scale()`: builds the result from `$this->x` three times (should be x, y, z); the result fails `validate()` unless
  x is 0. No callers found in source/server.
- `__construct(mixed $x, mixed $y, mixed $z)`: `$x` is a CubeCoordinate, an array with x/y/z, or a number; y and z
  are numbers or null. Left `mixed`. The values are cast `(int)` before `round()`, so fractional cube coordinates
  are truncated (and `round()` is then a no-op).
- `x`, `y`, `z` are `float` (always the result of `round()`), though they hold whole numbers.

### OffsetCoordinate.php
- `__construct(mixed $q, mixed $r)`: takes an OffsetCoordinate, an array with q/r, or two numbers or numeric
  strings (DB rows, AI rows). Left `mixed`.
- `distanceTo()` returns `float` (CubeCoordinate floats), not int.
- Snapshot sensitivity: making `q` a float (`3.0`) does not fail the replays, because json_encode writes 3.0 as `3`
  on the wire. Int/float of whole numbers is therefore invisible to the replay suite (and to clients).

### SystemData.php
- `addDataForSystem()`: new entries are appended with `self::$allData[] = ...` (integer keys), but the "already
  there" check looks up the string key `"<systemid>_0_<shipid>_<turn>"`, which never exists, so every call creates a
  new SystemData; the else branch (which also uses a different key, without the turn) is dead.
- `systemid`, `subsystem`, `shipid`, `gameid`, `turn` and `initSystemData()`'s arguments are left untyped: they come
  from ids and turns that may be int or numeric string depending on the caller (gamedata from the DB), and they
  reach the SQL tape, so coercing them could change the statements.

### ships/hit.php
- Not PHP: the file has no `<?php` tag and holds notes / pseudo-code (`public doFillSectionListWithStruct(...)`,
  `= ?;`). It is not in the autoload classmap and nothing includes it. Not converted; candidate for removal (the
  user decides).

### ships/ShipClasses.php (return types only so far; parameters and properties not started)
- 134 native return types added (60 void, plus bool/int/array/nullable class types), taken from the aava-php-docblocks
  @return tags, only for methods whose name is declared nowhere else in source/server (so no override had to change).
  The skip rule is by name, so it is conservative: unrelated classes with a same-named method also block it.
- `declare(strict_types=1)` is on. The 4 replays and the class test are green, but they exercise only part of the
  file: built-in calls with a numeric string (abs, round, max on DB values) on unexercised paths would now throw.
  Worth a coverage check (tests/server/snapshot/coverage.php) before trusting it fully.
- Return types left off on purpose (docblock type not honest at runtime, or the value may be a DB numeric string):
  - `getSystemsByName()` returns null on one path though documented array; `doGetAttachSectionBearing()` too.
  - `getSystemProtectingFromDamage()` documented ShipSystem|null but returns `-array_sum(...)` / `array_sum(...)`
    numbers on some paths (likely bug or overloaded meaning).
  - `isDisabled()` returns `1` / `-1` (documented bool): a bool return type would change the value.
  - `getSpeed()`, `getLastTurnMoved()` return MovementOrder speed / turn, which may be numeric strings from the DB.
  - `getEWbyType()`, `getOEWTargetNum()`, `getAllOffensiveEW()`, `getAllEWExceptDEW()` sum EW amounts (DB values).
  - `getTurnDeployed()`, `getTurnPlaced()`, `getHitSection*()` / `getAttachSection()` location and profile results,
    `getCommonIniModifiers()` (EdfExposure scale may be float), `getReinforcementArrivalIniModifier()`,
    `clampChameleonFiringMode()`, `isElint()` (returns getSpecialAbilityValue, mixed), `hasPreFireWeaponsReady()`,
    `isChameleonDisguisedFrom()`, `getVariableDamage()`, `getEffectiveForward/SideDefense()`,
    `getArrivalOrderClaim()`, and the bool-property getters `isSkinDancer()`, `getCommandControl()`,
    `getAdvancedArmor()`, `getHardAdvancedArmor()`, `getEMHardened()` (faction files may set 0/1).
  - Docblock types `mixed`, `int|float|null`, `string|null` and methods with overrides outside the file
    (stripForJson 194, onIndividualNotesLoaded 63, generateIndividualNotes 56, getInitiativebonus 49,
    onConstructed 30, getDamageMod 14, ...) are still to do; those need the overrides typed in the same commit.

## Test harness notes
- Static ship generation (generateStaticShipFile.php) writes into source/public/static; to keep source/public
  untouched it was run from a copy in the container's /tmp with its output paths sed-ed to /tmp/fvstatic and
  `__DIR__` pointed at the worktree. It runs clean (92 JSON files, no warnings).

## Batch 2: evidence tooling (tools/strict-types/)

- ShipClasses.php and FighterFlight.php got the recorder's types: 249 parameters, 81 return types, 22 void,
  179 properties (tools/strict-types/apply.php; no hand edits). 205 of the 315 methods in the two files were reached
  by the suites plus the static ship generation; the rest stay untyped.
- The first apply (evidence from the two suites only) passed both suites but broke the static ship generation:
  `getSystemsByNameLoc($name, int $location)` was given `'1'` by Officers::sideReach (enhancement offer lists, which
  classes.php leaves off), and ShipClasses.php is strict, so it threw. The static generation is now a third
  evidence source in collect.sh, and `$location` is `int|string`.
- ShipClasses.php has `declare(strict_types=1)` (batch 1): its own calls into the new parameter types are strict,
  not coercive, so an untested path inside the file that passes a numeric string throws instead of converting.
- `int|string` evidence (DB values leaking as numeric strings) in these files: `$turn` of isDestroyed,
  getAllFireOrders, getLastTurnMovement, isHitSectionAmbiguous; the `iniative` and `spawned` properties; and others
  in /tmp/fvtypes/report.txt of a run. Each is a candidate for an `(int)` at the source before Phase B.
