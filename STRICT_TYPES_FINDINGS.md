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
