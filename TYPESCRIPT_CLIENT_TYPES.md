# TypeScript Client: Types to Check

The types are built from how the old client USES the data (TYPESCRIPT_CLIENT_PLAN.md, Phase 2): the old client is treated as gospel, even where its usage looks illogical. This file collects the type-level findings to check later - mixed value types (`number | string` ids), sentinel values (`iniative: "N/A" | number`), fields that usage and the real game JSON disagree on, guessed (`// provisional`) types, and casts added because a type would otherwise have forced a code change. Each entry matches a greppable `// TYPE-ODDITY: …` comment in the code.

Possible bugs, bad patterns and illogical code go to TYPESCRIPT_CLIENT_REFACTOR.md instead. Append only; don't read this file otherwise.

- gamelobby.ts: gamelobby.php's inline-script lexicals `cachedFleets`, `fleetDropdownList`, `fleetDropdownButton` are ambient `declare`s typed `Any` (`// TYPE-ODDITY:` at the top of the file); `slot.lastphase` arrives as a number or a string (compared with `>= "-2"`).
- Fire orders (survey 2026-12-01): `ships[].systems[].fireOrders[].x` / `.y` arrive as numeric strings (118) or integers (56). Type them `number | string` (or the hex-target sentinel the code uses) in the fire-order session, with a `// TYPE-ODDITY:` note where the client compares them.
- Ship (session 2), all marked `// TYPE-ODDITY:` in `types/ship.ts` / `model/ship.ts` / `legacyGlobals.d.ts`:
  - id-keyed maps (`attached`, `hasAttached`, `hasAttachedFacing`, `skinDancing`, `structures`, `hitChart`) arrive as `[]` when empty (PHP `json_encode` of an empty array); typed `PhpMap<T>` = `Record<string, T>`.
  - `iniative`: "N/A" in every blueprint (so in lobby entries), a number on every game ship. `team`: null in blueprints.
  - `isd`: a number, a label ("Ancient"...) or a numeric string (7 of 2,990 blueprints).
  - `Huge` is a number while its sibling `Enormous` is a boolean.
  - `rollcost` / `pivotcost`: null in 8 blueprints, read without a guard (null -> 0 in arithmetic); typed `number`.
  - `hasAttached` / `attached` may come as `false` (the constructor normalises it; none in the local games).
  - Legacy calls `parseInt` / `parseFloat` on fields that are always numbers (~70 places); allowed globally rather than cast.
  - `flightSize`, `maxFlightSize`, `offensivebonus`, `freethrust` exist on flights only but are read in flight branches without a guard; typed required, with a note.
  - `movement` is an array that legacy walks with `for...in` and splices with the string keys; left `Any` for the movement session.
- ShipBlueprint (session 3): a unit bought in the lobby gets a temporary STRING id (`Date.now() + Math.random().toString(36)...`), so lobby ids are `number | string`; `occurence` is the server's spelling; `unofficial` is a boolean or a label string (3 of 2,990 blueprints); the lobby's enhancement markers are 94 separate boolean fields on the unit.
- ShipSystem / Weapon (session 4): `boostEfficiency` is a number, a string, or null (on non-boostable systems); `minDamage`/`maxDamage` and `turnsloaded` are null on some weapons but used in comparisons and arithmetic without a guard; `startArc`/`endArc` are null on systems without arcs; `structureHomeLocation` is a number, null or `[]`; `arcDisplayRange` is compared `> 0` on weapons that lack it; `Weapon.getModeNameForEnemy` reads `weaponClass.firingMode` on a string (throws; refactor list); a craft's `systems` are id-keyed in the JSON and an array once SystemFactory builds them; several class-specific fields are read without a guard inside branches keyed on class or name (`parentId`, `direction`, `thrustwasted`, `reinforceAmount`, `linkedFiringGroup`, `missileArray`), typed required with a note.

