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

## Batch 3: firing evidence, types corrected

- collect.sh now also runs firing.php (every mounted weapon class fired in memory). Evidence: 8,466 of the 12,345
  instrumented functions and methods of source/server (faction files included) were called.
- What was wrong: the batch 2 evidence (two suites + static generation) never saw OffsetCoordinate positions,
  int turns, float initiative and a null analyst claim, which the new games and firing.php reach. `apply.php --check`
  found 26 contradicted types of the 581 the conversion had written and could judge (120 have no evidence; they are
  mostly batch 1 docblock return types and stay as they are):
  - `$turn` typed `string` (12 methods: getDEW, getOEW, getOEWTargetNum, getEWbyType, getDamageMod, getHitChanceMod,
    getDisguisedDEWFor, checkIsValidAffectingSystem, getSystemProtectingFromDamage, onConstructed, ...): ints arrive
    too. The coercion turned int turns into strings silently. Now `int|string`.
  - `getHitSection`, `getHitSectionPos`, `isHitSectionAmbiguousPos` `$turn` typed `int`: numeric strings arrive.
  - `getBearingOnPos($pos)` `array` and `getSystemProtectingFromDamage($pos)` `?array`: OffsetCoordinate arrives
    (the firing test's hex-targeted modes). Now `array|OffsetCoordinate` / `array|OffsetCoordinate|null`.
  - `getStructureSystem(int $location)`: an array arrives (some caller passes a location list). Now `int|array`.
  - `getAnalystScanClaim(): array` (batch 1, docblock): returns null. Now untyped.
  - `getDamageMod(): int`, `getHitChanceMod(): int`: floats returned. `calculateCombatValue(): int|float`: a numeric
    string returned (now `int|float|string`). `$iniativeadded`, `$unmodifiedIniative`: floats.
  - `OffsetCoordinate::moveToDirection(int $steps)` (batch 1, by hand): a float arrives. Now `int|float`.
- Why the tooling made them: the recorder saw only coerced values for members already typed, and nothing stopped a
  wrong type from being kept. Fixed: instrument.php strips from the instrumented copy every type that is not in the
  pre-conversion source (base.sh), so evidence is always raw; `apply.php --check [--strip]` judges the written types
  against it and strips contradicted ones over the whole hierarchy; the applier then writes them again. The applier
  also adds return kinds that show in the code (`return -array_sum(..)`, casts, comparisons, concatenation) to the
  observed ones, not just literals.
- SystemData: now typed from evidence (`$systemid`, `$subsystem`, `$shipid` int; `$gameid`, `$turn` int|string). The
  batch 1 worry (coercion changing the SQL tape) does not apply: int|string keeps the value as it is.

## Batch 4: lib, controller, handlers (one commit each, applier only, nothing dropped)

- lib: 84 params, 42 returns, 22 void. controller: 197 params, 33 returns, 119 void. handlers: 279 params,
  99 returns, 65 void. No suite, `php -l` or static generation failure, so nothing was dropped; `--check` after each
  re-collect: 0 contradicted. Most `void` there comes from the code shape alone (no `return expr;` in the method
  or any override), not from evidence: 326 written types in all have no evidence yet.

## Batch 5: red flight tests fixed; no written non-void type without evidence

- The fighter-flight firing pass (6bb200909) showed `EdfExposure::accumulate($system)` receiving null (Lightning
  Array and Medium Lightning Array at a flight: the flight has no Engine/CnC/... to look up). Re-collected,
  `--check --strip` and re-applied: `?ShipSystem`. Also `getBlanketDEW` `$turn` int|string and
  `getSystemProtectingFromDamage` `$damageWasDealt` int|bool.
- Policy (user, 2026-12-18): a written non-void type without runtime evidence is removed unless the code alone
  proves it; void (decided from the code over the override subtree) stays. `apply.php --check --unevidenced
  --strip` does it. 34 such types were left (the batch 1 docblock returns had mostly been re-derived from evidence
  by batch 3); 11 are proven by the code (all returns literal / comparison / `new X`) and stay. Removed 23, plus 1
  proven return (CubeCoordinate::scale, stripped with its family since its parameter had no evidence):
  - ShipClasses.php 18: returns of buildChameleonPhantom, calculateCombatValueOld, chameleonWeaponTierMatches,
    getChameleonArmingMirror, getChameleonBlueprint, getChameleonMaskedName, getChameleonSensors, getChameleonSheet,
    getChameleonWeaponMap, getHitSystemByDice, getHitSystemPos, getLuckyArms, getProfileCoatingReduction,
    getUndamagedSameSystem, isChameleonDisguised, isTargetableBy, stripForJsonDisguised, StarBase::getMainReactor.
  - CubeCoordinate.php 3 (+1): scale `$scale` (and its proven return), getFacing, getNeighbours.
  - OffsetCoordinate.php 1: getNeighbours. SystemData.php 1: static `$allData` (statics are not recorded).
  - Kept as proven: chameleonArcCovers, claimSystemEnhancementMount, getCrewQuality, getProfileCoatingFacing,
    isBulkBought, isDestroyedByDamage, isHull, replaceEnhancementSystem, CubeCoordinate equals, subtract.

## Batch 6: Phase and model (factions excluded), one commit each, applier only, nothing dropped

- Phase: 1 param (the phase classes implement the project's own Phase interface, whose untyped declarations block
  the rest). model/*.php: 456 params, 60 returns, 43 void, 77 properties. model/systems: 690 params, 195 returns,
  273 void, 427 properties. model/weapons: 1627 params, 801 returns, 2264 void, 645 properties.
- After each: re-collect, `--check --unevidenced` (0 contradicted, only the 10 proven returns unevidenced),
  the three suites, `php -l` and the static generation: all green, so nothing was dropped.
- Evidence reach (methods called by the tests / methods in the files): model/systems 622 / 1113 (56%),
  model/weapons 3533 / 4828 (73%), model/*.php 192 / 344, Phase 20 / 39.
- Untyped (scripts/untyped-count.php) before -> after: params 14,601 -> 11,827; missing returns 7,486 -> 3,850;
  properties 13,858 -> 12,709.
- Still open: override families that reach into model/ships/<faction>/ (stripForJson, onConstructed,
  generateIndividualNotes, ...) stay untyped until the faction files are in the same run, and every override needs
  evidence; the Phase interface (own interfaces are skipped by the applier).

## Batch 7: ai, own interfaces

- ai/: evidence reach 95 / 930 methods (10%) before; tools/strict-types/ai-driver.php (collect only) plays the
  deciders on the 93 recorded submit steps: 601 / 930 (65%). Typed 645 params, 546 returns, 46 void, 81
  properties. Still unreached: AIDriver, AISeats, AIBenchmark, FleetComposer (game setup / DB driving), BoardingRules,
  Gravity Net / Gravitic Shifter / Boost / Limpet deciders (no recorded game has those weapons or boarding).
- The deciders' evidence contradicted 3 earlier types, stripped and re-applied: EW::getBlanketDEW / getSupportedDEW
  return int|float (was int), Weapon::getMeteorDefenceOrder `$turn` int|string (was string).
- Own interfaces (Phase, SpecialAbility, DefensiveSystem, EdfSource) are now part of the hierarchy; before, every
  method of a class implementing one was skipped. Phase::advance got `: void` (all six phases agree); EdfSource
  getEdfRadius / isEdfActive `?int $turn` with int / bool returns. Re-applied Phase, model/*.php, systems, weapons:
  176 params, 124 returns, 358 void, 428 properties (mostly ShipSystem / Weapon members now unblocked).
- Nothing dropped: three suites, ai-driver, `php -l`, static generation green; re-collect `--check` 0 contradicted.

## int|string members (numeric strings next to ints), for an (int) at the source before Phase B

**Phase B, batch 16 (2026-12-18): fixed at the source.** DBManager::query() casts integer columns to int (by column
name: int / tinyint in every table that has the name, from information_schema), LAST_INSERT_ID is ?int, and the
entry scripts cast GET gameid / turn / phase. Prepared statements already gave ints (mysqlnd binary protocol).
MYSQLI_OPT_INT_AND_FLOAT_NATIVE was checked (PHP 8.4 mysqlnd: query() ints and doubles native, DECIMAL stays a
string, prepared statements unchanged) but not used: the tapes replay query() rows as recorded strings with no column
types, so the option would differ between live and replay. New base tree aava-php-base-casts 6bf6f02d4
(8d3960b09 + the casts only); re-recording the four suites from it changed no snapshot byte (replies use
JSON_NUMERIC_CHECK, tape parameters are strings). `apply.php --check --wide --strip` (new) strips an int|string
parameter or property whose fresh evidence has no string; after strip + re-apply: about 620 int|string narrowed
(571 `$turn`, 38 `$gameid`, `$id`, `$phase`, `$creator`, `$points`, `$playerid`, `$userid`, `$currentGameId` ...).
Left mixed, not DB integer columns: `$displayName` (faction data), `$notekey` / `$notekey_human` / `$firingmode`
(varchar note keys), fire order `$x` / `$y` / `$type` (varchar), PlayerSlot `$depx` / `$depy` (DECIMAL), `$isd`,
`$side`, `$location`, `$targetId` and a few singles. Returns are not narrowed by --wide (a return type is the union
over the overrides; 3 int|string returns left). Open: ShieldSystem-like `$tohitPenalty` / `$damagePenalty` (18
declarations: Shield, ShadingField, Particleimpeder, InterceptorMkI ...) oscillate between apply (int|float) and the
static rule (sees string through getOutput's int|float|string return), so they are left untyped.

The list below is the batch 6 state, kept for the history:

Where the value comes from, as far as the callers show; not fixed. The int|string type keeps each value as it is.
- `$turn` (the large group): TacGamedata::$turn and fire / movement order turns come from DB rows as numeric
  strings when a game is loaded; ints come from arithmetic (`$turn - 1`), the phase code and in-memory games
  (firing.php). Members: BaseShip / FighterFlight getDEW, getOEW, getOEWTargetNum, getEWbyType, getDamageMod,
  getHitChanceMod, checkIsValidAffectingSystem, getSystemProtectingFromDamage, getDisguisedDEWFor, onConstructed,
  getLastTurnMovement, isDestroyed (int|string|bool), getAllFireOrders, isHitSectionAmbiguous(Pos),
  getHitSection(Pos); Movement isPivoting, hasPivoted, hasTurned, hasRolled, isRolling, isHalfPhased, getJinking,
  getCombatPivots, getAmountChanneled; Firing isJumpingUnarmed; DBManager updatePlayerSlotPhase;
  SystemData __construct `$turn`, initSystemData `$currentTurn`. Source to cast: where TacGamedata and the orders
  are built from rows (DBManager getTacGamedata / getTacGame and the order loaders).
- `$gameid`: request parameters (`$_GET` / `$_POST['gameid']`, strings) and DB rows vs ints from created games:
  DBManager insertMovement, getTacGamedata, getTacGame, getSlotsInGame, submitSingleFireorder; Manager
  insertSingleMovement; SystemData __construct, initSystemData `$currentGameId`. Source: the entry scripts in
  source/public (gamedata.php etc.) and the DB row readers. Note DBManager updatePlayerSlotPhase and
  DiscordNotifier recordWaiting saw only strings for `$gameid` (typed `string`).
- DiscordNotifier recordWaiting `$playerid`: DB slot rows (strings) vs the session user id (int).
- BaseShip::$spawned: -1 default, the spawn turn from the DB row as a string.
- Batch 6, `$turn` again (same source): the Critical constructor and all its subclasses, DamageEntry, FireOrder,
  MovementOrder, DisengagedFighter, TacGamedata setTurn; in systems/weapons setSystemDataWindow (37 classes),
  shieldInteractionDamage, getInterceptRating, getPulses, rollPulses, getBoostLevel (some `|null`), onConstructed,
  getWeaponHitChanceMod, getExtraDicebyBoostlevel, firedOnTurn, isOfflineOnTurn, isOverloading(OnTurn),
  isDestroyed / isDocked / isDisengaged / isSplitLaunched / sumCriticalParam (`|bool`), hasCritical, setCritical,
  getFireOrders, getMaxPulses, getCurDamage, getAoE and about 15 more single members (see the apply reports).
- Batch 6, other DB row values: TacGamedata __construct `$id`, `$phase`, `$points`, `$creator`, setPhase, setId
  (game row); PlayerSlot `$depx`, `$depy` (slot row); WeaponLoading __construct, all six (tac_weapon_loading row);
  IndividualNote `$gameid`, `$notekey`, `$notevalue`; FireOrder `$x`, `$y` (`|null`, hex target from the row);
  HangarOps isFlowEnabled `$gameid`.
- Batch 6, saved system state read back from notes or rows: PowerCapacitor setPowerHeld `$newValue` and
  `$powerCurr`, PlasmaBattery `$powerCurr` and getOutput(), JumpEngine `$vortexCloseTurn`,
  ShieldReinforcement `$reinforceAmount`, ShipSystem getArmourAdaptive() and Weapon getSystemArmourAdaptive().
- Batch 6, faction data: KirishiacOrbital / Light / Heavy __construct `$pairing` (faction files pass both);
  Fighter __construct `$name` is int|string|array.
- Not DB leaks (sentinels or faction data, need a decision rather than a cast): `$iniative` ("N/A" until
  initiative is rolled), `$isd` (faction files write in-service dates both as ints and as strings),
  getSystemsByNameLoc `$location` (Officers::sideReach passes '1').

## Batch 8: the static assignment rule (outputMod regression)

- gamedata.php (recorded from the pre-typing base 8d3960b09) showed `ShipSystem::$outputMod` typed `int` was wrong:
  `effectCriticals` adds `round(..)`, PartialBurnout's outputMod is -0.5 (12 classes threw, 45 sent -12 for -12.0,
  235 lost `outputMod: 0.0`). Property evidence is read at the end of a run and missed the float. Now `int|float`
  (ShipSystem and Fighter); gamedata.php green without --update.
- tools/strict-types/assign.php: every assignment to a property in source/server must fit its type (README "The
  static assignment rule"); calls/returns get a narrow float/null check. Static kinds join existing evidence, so a
  re-apply widens (int -> int|float 100, int -> ?int 75, ...) instead of only stripping.
- Audit (all files the conversion had touched, one run, strip + re-apply to a clean --check): properties 414
  removed (an assignment of unknown kind: an untyped call, an array read, `$obj->p` on an unknown object), 86
  changed, 43 added; returns 7 removed, 80 changed, 183 added; params 43 removed, 230 changed, 3,018 added (one run
  over all touched files lets families that crossed directory batches qualify). Notable: AdaptiveArmorController
  AApertype / AApreallocated (`floor(..)` stored, was int), AmmoMissile rangePenalty (0.25), getOutput()-fed
  penalties, shieldInteractionDamage overrides (`max(0, $mod)` with a float $mod, was `: int`),
  ParticleRepeater::getPrevShotHitChanceMod, many `int` params receiving `$x ?? null` / `/ 2` at some call site.
- Noise to review before Phase B: an unresolved `$obj->m(..)` counts for every method m, so some params widened with
  kinds from unrelated classes (BaseShip -> int|BaseShip, ?OffsetCoordinate -> OffsetCoordinate|ShipSystem|null).
  Safe in coercive mode (wider), but worth narrowing with better receiver inference.
- Weapon::getIncomingPos was typed `: array` with a `return null` (weapon.php:1740): stripped by the rule.
- All four suites pass against the base tree (FV_SNAPSHOT_ROOT) and the typed tree; static generation, ai-driver
  (0 not ok), php -l green. Untyped: params 11,006 -> 8,031; returns 2,775 -> 2,599; properties 12,200 -> 12,571.

## Batch 9: faction files in the run

- One apply run over all of source/server, faction files included. apply.php: constructors are exempt from the
  ancestor rule (PHP does not check a constructor against its parent's), so they get their own evidence only; that
  typed 2,747 faction constructors (`int $id, int $userid, string $name, int $slot`) and the weapon constructors'
  arc/output parameters. Commits: the run's non-constructor changes (non-faction files plus the 439 faction files
  in the populate / getInitiativebonus / property families) first, then the constructor-only faction files in four
  alphabetical commits (independent of each other).
- Oscillating under strip + re-apply, left untyped with their families: Mathlib::addToHexFacing `$0`,
  MovementOrder __construct params 6-7, Ballistic __construct param 3, AIOrderBuilder::move 3-4,
  GravityWells::getPullPath 2, RammingAttack::getTerrainHexesAt 2 (the static rule reads int|float at a call site
  only while the family is untyped), AmmoMagazine::$remainingAmmo (assignments of unknown kind).
- --strip no longer eats the space after a return type (strip + re-apply had made `) {` into `): int{`).
- Untyped (scripts/untyped-count.php, faction files excluded): params 8,031 -> 6,781; returns 2,599 -> 2,037;
  properties 12,571 -> 12,555. With faction files: params 19,102 -> 6,889; returns 3,060 -> 2,046; properties
  12,604 -> 12,557.

## Batch 10: write-site evidence for properties

- Blocker report (ST_BLOCKERS, before): 371 untyped families, 12,157 declarations. The dominant cause was not the
  static rule but "no evidence for a redeclaration" (175 families, 10,238 declarations): weapon classes no run
  instantiates (FlakArray, Ammo, AmmoMissileTemplate, ...) left whole ShipSystem families ($name, $loadingtime,
  $priority, $fireControl, $range, ...) untyped. Static-rule causes were small by comparison (unknown receiver with a
  property read 204, array read 122, ...).
- Now: write sites recorded at runtime (README "Write-site evidence"), and an uninstantiated redeclaration's literal
  default counts as its evidence. Collect 69,453 write sites instrumented, 64,622 ran; collect ~2:50 in all.
- Typed 6,037 properties in one run; strip + re-apply left the batch-9 oscillators untyped (MovementOrder
  __construct 6-7, RammingAttack::getTerrainHexesAt, AmmoMagazine::$remainingAmmo, ...).
- DBManager::$connection got `bool|mysqli|null`, but the snapshot tests set a TapeConnection by reflection (outside
  source/server, which the static rule cannot see): DBManager is skipped by apply.php.
- Still blocking (after): 231 families, 6,121 declarations. Sites that never ran: BoostDecider.php:231 and
  firing.php:1946 (unknown receiver), PowerDecider / Officers / Enhancements writes into $fireControl, Nebula.php:130,
  customTrek / supportWeapons `$loadingtime = $x->loadingtime` copies; 33 families still lack evidence entirely; 12
  families (1,469 declarations: $displayName, $iconPath) have a grouped or static redeclaration.
- Untyped (faction files excluded): params 6,781, returns 2,037 -> 2,036, properties 12,555 -> 6,520. With faction
  files (`--all`): params 6,889, returns 2,045, properties 12,557 -> 6,522.

## Batch 11: child parameter widening

- apply.php `$paramPlan`: a parameter is typed when its nearest ancestor declaration is typed already or gets a type in
  the same run (the ancestor's kinds join the child's, so the child is never narrower; wider is legal), and no
  descendant already typed would be narrower. Before, every ancestor had to be untyped-with-evidence in the same run,
  so a family whose root was typed in an earlier batch never reached its children. One run over source/server typed
  562 params (calculateHitBase, onIndividualNotesLoaded, getInitiativebonus, generateIndividualNotes,
  beforeFiringOrderResolution, criticalPhaseEffects, fire, onDamagedSystem families and more); a second run adds
  nothing but the oscillators below (stable).
- Two inference passes. A 4-pass "fixpoint" was tried (865f4f91b): it does not converge, takes ~4 minutes, and
  spreads kinds from unresolved receivers (AmmoDirectWeapon::$ammoMagazine, RammingAttack::$designedToRam got
  int|float|numstr|string). Not kept.
- The new types resolve more receivers: `$ship->id` (BaseShip::$id is ?int) now reaches Sabotage / CaptureShip /
  RescueMission __construct, whose `$shipid` (and Sabotage `$systemid`) were widened to ?int by hand (what a strip +
  re-apply writes).
- Untyped (`--all`): params 6,889 -> 6,362; returns 2,045; properties 6,522.

### Needs a test / later deep dive

- Oscillators, left untyped: every apply run writes them from the evidence and the next `--check` contradicts them
  (the static rule sees int|float or null at a call site only while the family is untyped). Fixing needs either a
  cast at the source or a run that records the float: AIOrderBuilder::move (`$speed`/`$heading` from AIFallback.php:353),
  GravityWells::getPullPath `$heading` (GravityWells.php:69), Mathlib::addToHexFacing `$facing` (movement.php,
  gravitic.php), MovementOrder __construct params 6-7 (MovementGamePhase.php, ~19 sites), Ballistic __construct
  param 3 (TacGamedata.php:427), RammingAttack::getTerrainHexesAt `$facing` (specialWeapons.php:2906),
  AmmoMagazine::$remainingAmmo (baseSystems.php:18041 / 18071, assignments of unknown kind). Strip the whole set
  again after any apply run over these files (`git checkout` of those signatures).
- Property write sites that never ran in any recorded game, so they block their families: BoostDecider.php:231
  (unknown receiver; no recorded game boosts through the CPU decider), firing.php:1946 (unknown receiver), the
  `$fireControl` writes in PowerDecider / Officers / Enhancements, Nebula.php:130, the customTrek / supportWeapons
  `$loadingtime = $x->loadingtime` copies. Each needs a recorded game (or a test) that reaches it.
- Optional, not done: foreach value inference (a `foreach ($arr as $v)` where `$arr` has a known element kind from
  evidence); the remaining gaps of receiver inference are foreach values and array-element reads.

## Batch 12: new AI-vs-AI recordings, oscillator skip list

- Four new games, made through the server's own code (Manager::createGame, takeSlot, the lobby's fleet submit, fleets
  by FleetComposer; a scratch script, not committed) and recorded from turn 1 Deployment to turn 3 against the
  pre-typing tree (record.php with FV_SNAPSHOT_ROOT=tools/strict-types/base; FV_CPU_LEVEL picks the deciders' level):
  game990006-nebula (Nebula + Gravity Well, Kor-Lyan vs Orieni, hard), game990008-emstorm (EM Storm + asteroids,
  Torata vs Gaim, hard), game990010-officers (Cascor vs Grome with officers and enhancements), game990011-minors
  (Moons, Abbai vs Markab with officers). 195 steps, ~2.4 MB, run.php 5.4 s for all 16 games.
- Typing regressions the new games caught: BaseShip::getHitSystem / getHitSystemByTable `$weapon` typed ShipSystem,
  but EMStorm.php:238 passes a stdClass (fixed by strip + re-apply from the new evidence). Found by reading:
  Manager::submitForPlayer `string $ships`, but submitShipsForPlayer (the CPU path, autoComposeCpuSlot, AIDriver)
  passes the built ship array - widened to array|string by hand (no test reaches the CPU submit path yet).
- apply.php ST_SKIP: the oscillators are never written again (AIOrderBuilder::move, GravityWells::getPullPath,
  Mathlib::addToHexFacing whole; MovementOrder::__construct 6-7, Ballistic::__construct 3,
  RammingAttack::getTerrainHexesAt 2; AmmoMagazine::$remainingAmmo).
- Methods with evidence 9,427 -> 9,566 of 12,353. `--all`: params 6,362 -> 6,107, returns 2,045 -> 1,934,
  properties 6,522 -> 6,438.
- Leftover empty LOBBY games from setup attempts: 990005, 990007, 990009 (harmless).

## Batch 13: grouped and static declarations

- apply.php splits a grouped declaration (`public $a, $b = 1;`, also multi-line) into one declaration per line when a
  member's family gets a type (members left untyped stay as they were; not split with a comment or attribute between
  the members: the family then stays untyped, "grouped, not splittable"). A static declaration is no longer counted in
  a non-static family (PHP forbids static and non-static along one inheritance line).
- Fresh collect, whole-tree apply (+87 properties from the split alone), then strip + re-apply to 0 contradicted /
  0 static failures (the fresh evidence contradicted 150 older param types, mostly a null at changeFiringMode /
  onConstructed; re-written nullable). `--all`: params 6,107 -> 6,110, returns 1,934 -> 1,932, properties
  6,438 -> 5,513.
- Tried, not kept: passedByRef resolving own calls (a variable passed to an own method counts as by-reference, so
  `$weapon` in BoostDecider::refresh is an unknown receiver; that site alone blocks 886 declarations in 18 families).
  Resolving the callees made apply.php exhaust memory (>3 GB in the call-site `sure` collection); needs a cheaper
  design (e.g. a precomputed set of own methods that take any parameter by reference).
- Top blocker sites now (declarations, families): BoostDecider.php:231 (886, 18; above), BuyingGamePhase.php:706/722
  and ShipClasses.php:1189 (863, 6; `$x->name =` on a local of unknown kind / untyped call: the `$name` families),
  firing.php:1946 (672, 5; `$fire->priority = $weapon->priority`, unknown receiver), the `$loadingtime` copies in
  customTrek / supportWeapons and baseSystems.php:7919 (643), Shuttle.php:1157 (618, `$iconPath`), the `$fireControl`
  writes in ammo.php:19 (array,null,int), PowerDecider and Enhancements (596).

## Batch 14: receiver and local inference (assign.php)

- Ran vs never ran: a write site of unknown kind or on an unknown receiver is judged by its write-site evidence whenever
  that site key has any (siteKinds), so every remaining "unknown ..." blocker is a site with no recorded write. Checked the
  top ones against types.json: firing.php:1946 is the `priorityAF` branch (a FighterFlight target in preparePreFiring; its
  sibling :1941 ran and is judged), :2224/:2229 never ran, BoostDecider.php:231 (refresh) never ran, BuyingGamePhase.php:706/722
  (bulk copies) and ShipClasses.php:1189 never ran. No site that ran still blocked: no key bug.
- By-reference: own functions and methods that take a parameter by reference are precomputed by name and position
  (byRefPos); only those (and dynamic callee names) make a local passed to them unknown. The narrow rule ($sure, params
  and returns) keeps the old reading: resolving more locals there widened the joined evidence and strip + re-apply
  oscillated (500+ params per round).
- Call resolution: overrides below the class count only for `$obj->m()` and `static::m()`; `new X`, `parent::`,
  `self::`, `X::` run the implementation found upwards. `parent::__construct(...)` in every ship file was fanned out to
  all ~2,750 ship constructors (12.8M call-site entries); now 0.35M, apply 47 s / 2.6 GB -> 25 s / 2.25 GB peak.
  Call sites on an unknown receiver are kept once per method name (sureStar), not copied to every method of that name.
  apply.php frees the previous pass's StAssign before building the next.
- Element kinds: the recorder samples array elements (first 16, objects lifted to their root class) in param, return
  and property evidence (types.json paramElems / returnElems / propElems). A foreach value variable and an array read
  `$a[..]` take the element kinds of a property read on a resolved receiver (every declaration up and below the class,
  all array-only evidence) or of an own call's return. Key variables and by-ref foreach stay unknown.
- Gains (dry runs on the fresh evidence, typed tree at batch 13): old assign 15 properties pending; with by-ref +339
  (and 28 params); with element kinds +1,017. After strip + re-apply to 0 contradicted / 0 static failures:
  `--all` params 6,110 -> 6,105, returns 1,932 -> 1,931, properties 5,513 -> 4,504.
- ST_SKIP: DamageEntry/FireOrder/IndividualNote::$turn (oscillators: typed int|string|null, ~200 params reading
  `->turn` then read float; they stay as the loop left them, not re-typed).
- `$fireControl` (ammo.php:19): the evidence at the site is array only; the static kinds are null|array because
  `$fireControl` defaults to null and the `!= null` guard is not modelled. The family still has PowerDecider.php:505
  (`$entry['boosted']['fireControl']`, unknown receiver, never ran). Left untyped.
- Blockers now (families, declarations): property read 42/2,109; unknown receiver + local of unknown kind 37/1,564;
  local of unknown kind 27/1,357; unknown receiver + array read 31/987; unknown receiver + untyped call 23/958;
  by-ref argument 1/596; foreach/list target 6/226. Top sites: BuyingGamePhase.php:706/722 and ShipClasses.php:1191
  (`->name`, 863), BoostDecider.php:231 (782, now a resolved receiver; the value `$copy->$name` is an untyped call's
  result), the `$loadingtime` copies (643), Shuttle.php:1157 (617), `$fireControl` (596).

## Batch 15: tests for never-run write sites

- record.php buys a LOBBY game first (FV_LOBBY_FLEETS); game990012-buying (Hyach vs Ipsha, hard, from the purchase to turn 3:
  officers, enhancements, bulk mines and OSATs) recorded on the base tree, 72 steps, 1.0 MB. Covers BuyingGamePhase.php:706/722.
- classes.php `_shuttles`: the 116 classes in Shuttle.php (16 KB). Covers Shuttle.php:1157 (ShuttleIpsha::populate).
  Dubious, not changed: ShuttleIpsha is missing from HangarOps::$factionShuttleMap, so an Ipsha carrier launches the
  generic Shuttle and the class is built nowhere in a game.
- ai-driver.php plays Initial Orders again at Hard for games recorded below it. BoostDecider::refresh (BoostDecider.php:231)
  still never runs: the Brakiri game's Hard power plan buys no weapon boost. Not covered.
- firing.php:2224/2229 do run (batch 14's note was wrong); :1946 is preparePreFiring's priorityAF branch, and the firing test
  never runs Pre-Firing (pre-firing weapons fire as normal orders through prepareFiring). Not covered; no longer a top blocker.
- Not covered: ShipClasses.php:1191 (Chameleon disguise `->name`, 863 declarations), the `$loadingtime` copies (643).
- Typing regression found by the buying game: BaseShip::$id is ?int, but BuyingGamePhase wrote submitShip's numeric string
  (coerced to int in the typed tree; in the base tree later calls in that request got string ids, so ~40 params saw string).
  Fixed at the source with an (int) cast, as Manager::insertSingleShip already does; snapshots equal on both trees.
- Fresh collect, whole-tree apply, one strip (386 types, 19 static param failures: nulls at call sites) + re-apply, then
  stable: 0 contradicted, 0 static failures. `--all`: params 6,105 -> 5,934, returns 1,931 -> 1,840, properties 4,504 -> 3,874.

## Batch 17: Phase B step 2, declare(strict_types=1) per file

- Decision rule (tools/strict-types/strict.php): the recorder now keeps the scalar argument kinds of every call into an own
  function per CALLER file (types.json callerArgs; '-' for callbacks from built-ins, which stay coercive). A file is safe
  when, against the typed tree's native types, no recorded call from it passes a scalar its parameter takes only by
  coercion, no function declared in it returned one, no property write in it stored one, and PHPStan 2.3.7 level 5
  (php-docblocks vendor, run over the files WITH the declare, so it checks them strictly) reports no scalar-to-scalar
  argument error for a built-in in it. Files none of whose functions ran are left out.
- Result: evidence shows no coercing call, return or write anywhere (expected: Phase A types are unions of the same
  evidence). PHPStan found one real case: customEscalation.php:2001/2009 `json_encode("...", true)` (bool to the int
  $flags; TypeError under strict). Its other built-in findings were callback / array mismatches (usort closures
  returning float, json_decode of an array in DBManager:3658/3823), the same in both modes, so not counted.
- Strict: 3 -> 2,872 files (Phase 8, ai 13, ai/deciders 17, controller 4, handlers 15, lib 10, model 17, model/ships
  7, model/systems 4, model/weapons 28, source/server 2, faction files 2,744 + the 3 before). Gates green.
- Not strict: customEscalation.php (above); no evidence (46: random_compat polyfill 10, rule classes, ChatMessage,
  BlueprintCache, Debug, EffectsTestScenario, PollInstrument, ShipEditorSaving, EdfNetLinks, ElintModules, some ai /
  controller files, CylonBasestar_old, sabreFtr, lacannaReev); no leading `<?php` line (BOM / blank first line):
  CylonBasestar.php, wlcChlonasTekKashi.php, haltona.php.
- Risk not covered: built-in calls PHPStan cannot see (mixed values from untyped members: about 5,900 params and 3,900
  properties are still untyped) and code no test runs.
- `$damage` / `$armour` / `$output` (the clone question): assign.php already resolves `clone X` to X's kinds. The cause
  was the element read: Ammo extends Weapon extends ShipSystem and redeclares `$damage` (the warhead value, int), so
  ShipSystem::$damage is one family with Ammo's and `$this->damage[0]` had no element kinds; `$synthetic` was an
  unknown receiver and `$synthetic->damage = $sumDamage` joined int|float into EVERY `damage` family (DamageEntry,
  Ammo ...). elemKinds now lets an int / float / null redeclaration contribute null, so the site resolves to
  DamageEntry (ST_TRACE=<prop> prints every static write of that name). `$strippedSystem` is a stdClass and was already
  skipped. Still untyped: ShipSystem::$damage (family with Ammo: array and int; setDamages() at ShipSystem.php:1327 and
  the dualWeapon / duoWeapon copies never run), `$armour` (Enhancements.php:2964, baseSystems.php:2101 unknown kind),
  `$output` (Enhancements.php:3185 reads a property of an unknown receiver; baseSystems.php:16516 writes numeric
  strings). Note: an unknown-receiver site's kinds join every family of that name (apply.php, the props join), also
  when its write-site evidence shows which family it wrote; judging those by siteKinds would stop the pollution
  (DamageEntry::$damage carries `array` from it).
- A re-apply wrote only the known $tohitPenalty / $damagePenalty oscillators (reverted). Counts unchanged: params
  5,924, returns 1,840, properties 3,893.

## Batch 18: AI-vs-AI smoke test on the strict tree

- tools/strict-types/smoke.php / smoke.sh: new games named `smoke-<run>-<n> A vs B` made through Manager::createGame,
  takeSlot, the lobby buy (FleetComposer, else a random catalogue pick; officers / enhancements on odd games), every 3rd
  game a CPU seat (autoComposeCpuSlot + AIDriver::run), rules rotated (nebula, gravity well, asteroids, EM storm, moons,
  dust, terrain drift, simultaneous movement, desperate, friendly fire), levels easy / normal / hard, to Initial Orders
  of turn 5-7. Every Throwable, error reply and Debug::error line is kept per game; `report` groups them.
  `sh tools/strict-types/smoke.sh 0 48 16 /tmp/fvsmoke` (FV_SMOKE_SUBDIR for a worktree). Needs apc.enable_cli=1
  (without APCu getTacGamedataJSON answers GENERATING and never advances).
- ~240 games over 4 runs (games 990013-990224), all 88 catalogue factions. Typing bugs found (base tree untyped, so all ours):
  DBManager.php mysqli::real_escape_string(int) on every fire-order insert (the tape's userland connection hid it from
  every suite) -> DBManager.php coercive again; PlayerSlot $playerid / $playername null for an empty lobby slot (createGame
  failed); BaseShip::$pointCostEnh2 float; DamageEntry $shields float; WeaponLoading $loading null; Mathlib::isInArc
  float arcs; Officers $rolled float (laser, religious, surge, ion, graviton); TrekShieldProjection(+Kelly)::getUsedCapacity,
  Hazards::board / chanceOn, EWDecider::fleetOffence, PowerDecider::balance float returns; Fighter::getArmourAdaptive
  string return (as ShipSystem's); Dice::d(91.0) from ShipClasses hit charts -> d takes int|float, dice.php coercive.
- Not typing (pre-existing): Manager's `catch(exception)` misses Error, so a TypeError skips the rollback and the player
  submit lock (later submits: "Failed to get player lock"; in one process, "Unrecognized phase '4'" after a broken Firing).
  array_diff(-1, [...]) at Manager.php:2635 when activeship is an array and the game's is an int (smoke input; fails on
  the base tree too, an internal function's array parameter).

## Batch 19: tape signatures, possible floats, Manager catches, smoke until clean

- Tape.php: TapeConnection / TapeStatement / TapeResult take mysqli's native signatures (checked with Reflection), so
  the suites now fail on `real_escape_string(int)` from a strict caller (checked by removing the casts: run.php red).
  DBManager.php is strict again, with `(string)` at the 14 fire-order real_escape_string arguments. The firing, gamedata
  and ai-driver fakes are Tape subclasses behind the same TapeConnection, so they are faithful too.
- assign.php narrow rule counts a possible float (README, batch 19). Fresh collect (/tmp/fvtypes19), --check flagged
  ~1,600 params/returns, strip + re-apply x5 to 0 (3 ShipMover turn-delay returns/params widened by hand: an
  oscillating chain). Net +1,176 float members in 91 files.
- Manager.php: the 9 catch blocks that end a transaction or release a submit lock catch \Throwable (same bodies).
  The other 25 (log-only or rethrow-only) are unchanged.
- Smoke rounds (96 games each, ids 991000+): round 1 (before the float rule) 4 typing errors: Nebula::fireControl /
  interceptRating float, AIView::rollDamage float, BoostDecider::shotValues null - all covered by the re-apply.
  Round 2: 1 (WeaponLoading $loading null, a batch-18 hand fix lost to the strip; now on ST_SKIP). Rounds 3 and 4: 0.
- Not typing: 12-17 games per round stay in the lobby because a random catalogue pick costs more than the points
  ("Fleet too expensive", smoke input). Two games in round 1 "stuck" behind the Nebula TypeError (consequence).

## Batch 20: Ammo's warhead $damage renamed $warheadDamage

- Ammo extends Weapon extends ShipSystem redeclared `$damage` (the warhead value, int) over ShipSystem's DamageEntry array,
  so the family held both. Renamed `$warheadDamage` in the 13 Ammo classes (Ammo, MissileB, MissileFB, MissileFY,
  LightBallisticTorpedo, LightIonTorpedo in ammo.php; CWConcussionFtr, CWProtonFtr; EWLightPlasmaMine;
  NexusLtPlasmaTorpedo; SWFtrConcMissile, SWFtrMissile, SWFtrProtonTorpedo; TrekFtrPhotonTorpedoAmmo's commented line):
  12 declarations, 15 reads (getDamage / setMinDamage / setMaxDamage). Lines found by reflection (class line ranges);
  nothing outside the Ammo classes reads it (launchers go through `$ammo->getDamage()`).
- Wire unchanged: the key is still `damage`. Ammo implements JsonSerializable (its public properties in order, with
  Ammo::JSON_KEYS renamed; ShipSystem's empty `damage` array, now also on every ammo object, is overwritten in its own
  slot, so the output is byte-identical) for json_encode of a whole ship (static ship file, BlueprintCache, classes
  snapshot), and MissileRack::stripForJson maps the key in its reflection loop (gamedata; key order inside an ammo
  entry differs, the client does not read `damage` off an ammo entry at all).
- The same rename on aava-php-base-casts (c2eec12eb), base.sh REF points at it, base rebuilt. No snapshot changed in
  either tree, nothing re-recorded.
- Re-collect (/tmp/fvtypes20), --check 0, apply: 12 properties (`int $warheadDamage`), second run 0. ShipSystem::$damage
  is still untyped: its only blocker is setDamages() (ShipSystem.php:1327, `$this->damage = $damages`, untyped
  parameter, never called; dualWeapon / duoWeapon forward it). `$armour` (Enhancements.php:2964, baseSystems.php:2101)
  and `$output` (Enhancements.php:3185) unchanged.
- Smoke round (48 games, 992000+): 1 typing error, not from the rename: BaseShip::doGetHitSectionPos($pos) `array` got an
  OffsetCoordinate (an AoE shot at a flight: AoE::AOEdamage -> Fighter::getArmourBase). Now `array|OffsetCoordinate`
  (as getBearingOnPos, which it passes it to) and on ST_SKIP. Second round (48 games, 992048+): 0 errors.

## Batch 21 (touch tests merged)

- Touch tests (tests/server/snapshot/touch.php) merged. Their snapshots were re-recorded from the current base tree
  (c2eec12eb, which has the Ammo rename): with Ammo's int `$damage` gone, 14 Ammo targets that used to throw
  ("foreach() argument must be of type array|object, int given") now run, on both trees.
- Typing regressions the touch tests found, fixed by hand and put on ST_SKIP:
  - `Shield::getCapacityAgainstShooter` `$shooter` is now `?BaseShip` (TrekShieldProjection and the Kelly variant pass their null default).
  - `Movement::rowField` `$move` is now `MovementOrder|array` (MoveLock::sameOrder passes an array row; the body has an is_array branch).
  - `setDamages(array $damages)` on ShipSystem, dualWeapon and duoWeapon: a dead method that blocked `ShipSystem::$damage`.
- Accepted (made-up argument): LightBallisticTorpedo built with fireControl 1; the real caller passes an array.
- Original bug, not changed: `dualWeapon::setDamages` and `duoWeapon::setDamages` pass the undefined `$damage`
  instead of `$damages` to the sub-weapons. Nothing calls them.

## Batch 22: unknown-receiver rule, ShipSystem::$damage

- Re-collect (/tmp/fvtypes22, 9,714 functions, 11,763 properties, 64,885 write sites ran), `--check` 0, static rule 0.
- `ShipSystem::$damage` (and Fighter's redeclaration) now `array`: the batch-21 hand type on setDamages() removed the
  last blocker. `$armour` and `$output` stay untyped, and would even with every site resolved: their evidence is 4 kinds
  (`$armour` int|float|array|null, `$output` int|float|string|null), over the 3-member limit. The sites besides:
  `$armour` Enhancements.php:2964 / baseSystems.php:2101 (reads / `+=` on a foreach value of unknown class);
  `$output` Enhancements.php:3185 (`$AActrl->AAtotal`, a property ShipSystem does not have, read through
  getSystemByName's ShipSystem) and customTrek.php:106 (`$this->baseOutput`, written `int|array`, evidence int only).
- Unknown-receiver rule (assign.php familyMayTake, apply.php join; README): a site that ran counts only for the
  families it wrote, now also in the evidence join; a site that never ran counts only for families whose runtime
  evidence shares a kind group (scalar / bool / array / object) with its static kinds. Measured with `ST_NO_UR=1` on
  the same tree and evidence: 0 more types. The unknown-receiver sites that block are of unknown KIND (untyped call,
  local, property read), never ran, so neither their site evidence nor a kind group can place them; e.g.
  ShipClasses.php:1191 `$disguised->name = $this->getChameleonMaskedName(..)` (a stdClass from stripForJson, but some
  stripForJson override has no evidence, so the receiver stays unknown) blocks `ShipSystem::$name` (811 declarations).
- `--check --unevidenced --wide`: only the known $tohitPenalty / $damagePenalty oscillators (12, not stripped) and
  the setDamages hand type (ST_SKIP).
- touchcheck.php (new): the written types against touched.json.gz: 0 contradictions over 1,892 targets.
- Gates: five suites, ai-driver 0 not ok, static ship generation (to /tmp) clean. Smoke (48 games, 993000+): 0 typing
  errors (7 games stayed in the lobby: random fleet too expensive, smoke input; 3 finished).
- Counts: params 5,922 -> 5,922, returns 1,841 -> 1,841, properties 3,863 -> 3,861 (of 28,025 / 12,355 / 14,078:
  78.9% / 85.1% / 72.6%).
- What blocks 95%: no evidence (2,613 of 12,327 methods never ran in any suite: their params and returns stay
  untyped by policy), and property families blocked by never-ran writes of unknown kind (blocker report: property
  reads 1,488 declarations, unknown receiver + untyped call 956, unknown locals 696, fireControl's by-ref argument
  at Enhancements.php:4444 596). Next lever: evidence for never-run code (record games that reach it, or let the
  static rule infer an own method's return from its body when it has no evidence).

## Batch 23: static return inference, hand-judged blocker sites

- Re-collect (/tmp/fvtypes23): same evidence as batch 22 (9,714 functions, 11,763 properties, 64,885 write sites).
- Lever 2, static return inference (README batch 23, StAssign::certainKinds): a method with no evidence gets a return
  type when every `return` is certain from the code (literals, casts, comparisons, `new X`, `$this`, constants, typed
  params the body never writes, typed `$this->prop`, `$this`/self/parent/own-function calls whose every runnable
  implementation has a native return type, built-ins with a declared return type, and arithmetic / ternary / coalesce /
  match over certain parts). Locals, array reads, other receivers: uncertain, untyped. Overrides by retPlan's rules as
  before. 729 on the first run, then chains (a written type makes its callers certain) to 0; 757 return types net.
  Mostly bool (262), int (150), int|float (105), array (68), string (42). check.php's "proven by code" uses the same
  inference, so `--check --unevidenced` keeps them (740 of 748 unevidenced non-void types proven). Params untouched.
- Lever 1, SITE_HINTS (assign.php, "file:line:prop" => recv / kinds / keep + why; apply.php warns on stale keys).
  27 hints over 8 sites/groups:
  - ShipClasses.php:1191 `$disguised->name`: recv null (the stdClass from stripForJson). Unblocked `$name` (863 decl.).
  - BoostDecider.php:231, 11 props: keep (same-named copy from AIView::boosted(), a clone of the same weapon).
  - Enhancements.php:4444 fireControl by-ref: keep (sysEnhBumpFireControl rewrites array elements in place).
  - customTrek.php:3461/4945, supportWeapons.php:847 `$loadingtime`: kinds int|float|null (WeaponLoading's typed
    property). The family became int|float|null; the strip + re-apply that followed widened getLoadingTime /
    normalload (one round, then `--check` 0).
  - AIView.php:1544 list() restore of range / rangeArray / hextarget / hextargetArray: keep.
  - customNexus.php:3608-3610, 4296-4297, customBSG.php:39-40 (constructor `$nrOfShots`, int default, callers pass int
    literals): int. baseSystems.php:17583 (`min(int, int|float)`): int|float.
  Result: 2,111 properties typed (untyped declarations in the blocker report 3,599 -> 1,488).
- Gates: five suites green, ai-driver 0 not ok, `php -l` clean, `--check` 0 (evidence and static rule), touchcheck 0
  over 1,892 targets, static ship generation (to /tmp) 92 files, no warnings.
- Smoke (48 games, 994000+): 0 typing errors. One game stuck on an original bug, not typing (the line is unchanged by
  the conversion): NexusLightChargeCannon::getSystemArmourBase (customNexus.php:7894) returns the undefined `$armor`
  for an EM-resistant target (an EnergyDrainingMine hit); should probably return the parent's armour. Left as is.
- Counts: params 5,922 -> 5,922 (78.9%), returns 1,841 -> 1,084 (85.1% -> 91.2%), properties 3,861 -> 1,750
  (72.6% -> 87.6%).
- Next blockers (ST_BLOCKERS): `$fireControl` (596 decl.) is a real conflict, not a site: Ammo's constructor takes
  int|float|array|null into the family (ammo.php:32), the batch-20 `$damage` pattern (a rename would fix it);
  plasma.php:2100 `$guns` compound op on unknown (83); `$shots` firing.php:199 / gravitic.php:1611 (64);
  AIView.php:3009 foreach target (63); `$defaultShots` int|float sites (customSW 130/206/330, pulse 29, gravitic 56:
  the family would need int|float, 51); InterceptModel.php:177 (50). Params (78.9%) are the far lever left: 2,613
  never-ran methods stay untyped by policy.

## Batch 24: $fireControl typed (no rename), parameter inference from call sites

- `$fireControl` is ONE meaning: Ammo's is Weapon's per-size array (fighters, mediums, capitals), copied from the
  launcher. No rename, wire format untouched (nothing on aava-php-base-casts changed, base.sh REF stays c2eec12eb).
  What differed: Ammo / MissileFB / SWFtrMissile `__construct` took `int|float|array|null $fireControl` (evidence:
  array|null only). The int|float came from a tool bug: StAssign::varKinds joined an untyped parameter's ANCESTORS'
  evidence by position also for constructors (MissileFY's untyped `$fireControl`, position 2, picked up Ammo's
  `$powerReq` and Weapon's position 2). Constructors no longer join (as apply.php's paramPlan already did); the three
  params are now `?array`; SITE_HINT ammo.php:32 (inside `if ($fireControl != null)`: never null). Result: 596
  declarations `array $fireControl` (+5 `?int $endArc` that followed). Five suites green on both trees.
- Parameter inference (README "Batch 24"): a method with no evidence gets a param type when every call site that can
  reach it resolves and its argument there is certain (certainKinds). 884 params inferred over 7 apply runs (681 on
  the first, chaining to 0); untyped params 5,922 -> 5,024. Skip reasons (last run, per param): uncertain argument
  2,333, constructor or magic method 848, named in a string literal 391, called outside source/server 214, no call
  site 131, unresolved call site 53, touch-test veto 34, only defaults 8, missing argument 4.
- The first apply gave 24 touchcheck contradictions (made-up touch arguments: bool <- int, BaseShip <- array, ...).
  Rule tightened: a touch-test veto (check only, never evidence): an inferred type is dropped when touched.json shows
  the base tree ran fine with a kind it does not take (34 vetoed). Then 36 params / 2 returns / 10 properties
  downstream failed `--check` (callers now typed `?int` etc.); strip + re-apply, 3 rounds, to `--check` 0.
- touch: TrekShieldFtr::doProtect now throws a TypeError on its made-up `$target` array (the base threw on it too,
  after changing state); added to touch/accepted.json with why. Nothing re-recorded.
- SITE_HINTS are line-keyed: ShipClasses.php:1191 moved to 1192 (a grouped `$forwardDefense, $sideDefense` was split)
  and the hint was updated by hand. A stale hint is reported by apply.php ("no write matches").
- Gates: five suites green (typed; base after task 1), ai-driver 0 not ok, `php -l` clean, `--check` 0, touchcheck 0
  over 1,892 targets, static ship generation (to /tmp) 92 files, no warnings.
- Smoke (48 games, 995000+): 1 typing error, not from this batch: AIView::flag() `int|bool|array|null` (evidence) got
  the string `flightExclusiveGroup` of the Mapmaker probes (a game with Walkers of Sigma-957 fighters). It returns
  any weapon property: now `mixed` by hand, on ST_SKIP.
- Counts: params 5,922 -> 5,024 untyped (78.9% -> 82.1% typed), returns 1,084 -> 1,084 (91.2%), properties
  1,750 -> 1,139 (87.6% -> 91.9%).
- Next: the batch-23 small blocker sites (plasma.php:2100 `$guns` 83, `$shots` firing.php:199 / gravitic.php:1611 64,
  AIView.php:3009 63, weapon.php:3696 `$shots` 61, `$defaultShots` int|float 51) are still open. Params: 2,333 never-ran
  params have an uncertain argument at some site (locals, array reads, other receivers): widening certainKinds to
  locals with one certain assignment would be the next lever; 848 are constructors/magic (left by design).
- Second smoke round (48 games, 995048+): 0 typing errors (8 stayed in the lobby, 39 active, 1 finished).

## Batch 25: certain locals, anchored SITE_HINTS, the batch-23 blocker sites

- Re-collect (/tmp/fvtypes25): same evidence as batch 24 (9,714 functions, 11,763 properties, 64,885 write sites).
- Task 1, certain locals (README "Batch 25", StAssign::certainLocal): a local whose first top-level mention is a certain
  plain assignment and whose every write is certain now counts as certain in certainKinds (return and parameter
  inference). Apply runs to 0 (5 runs): 191 params (129, 51, 5, 4, 2) and 277 returns (261, 12, 3, 1). `--check` 0,
  touchcheck 0 straight away.
- Task 2, SITE_HINTS keyed by `file|Class::method|prop#n` (nth write of the property in the method) with an
  informational `'line'`: a moved site still matches (noted), a key that matches nothing is listed as stale. The 29
  batch-23/24 hints were converted by a run printing old key => new key (`ST_HINT_KEYS=1`); the same run with and
  without the change wrote the same types.
- Task 3, blocker sites (11 hints): HyperplasmaCutter `$guns++` after `= 0` (int); meteor defence `$fire->shots = $guns`
  (FireOrder, int from the by-ref `max(1, (int)..)`) and HypergravitonBlaster's transfer order `max(1, $attempts)`
  (FireOrder, int); Weapon::changeFiringMode `$shots = $shotsArray[$i]` (keep: `$shotsArray` is never written, the line
  never runs); AIView::simulateGroup's list() restore (fireOrders, isCombined, alreadyConsidered, doNotIntercept) and
  InterceptModel::allocate's hextarget / hextargetArray restore (keep: the values read from the same properties);
  NexusFighterArray `$damagebonus` (int; no ship builds it).
- `$defaultShots` and `$normalload` were a tool bug, not sites: the property evidence join skipped writes through
  `$this` in a subclass that only inherits the property (evidence is keyed by the declaring class), so their int|float
  kinds blocked the family instead of joining it. Fixed (`ST_NO_DECL_JOIN=1` for the old behaviour). Together with the
  hints: 397 property declarations on the first run, then 11 returns; one strip + re-apply round (3 static failures:
  ChromaticPulseDriver::getChargeLevel, MediumLightningArray::getDischargePool, 2 params) to `--check` 0.
- Gates: five suites green, ai-driver 0 not ok, `php -l` clean, `--check` 0, touchcheck 0 over 1,892 targets, static
  ship generation (to /tmp) 92 files, no warnings.
- Smoke (48 games, 996000+): 1 typing error, older than this batch: LimpetBoreDecider::landing `int` (evidence) returned
  `max(0, (int)chance - totalIntercept)`, a float (FireOrder::$totalIntercept is int|float). Now int|float by hand, on
  ST_SKIP. Plus the known original NexusLightChargeCannon `$armor` bug (batch 23), which stalled one game. 7 games stayed
  in the lobby, 41 active.
- Counts: params 5,024 -> 4,833 untyped (82.1% -> 82.8% typed), returns 1,084 -> 796 (91.2% -> 93.6%), properties
  1,139 -> 722 (91.9% -> 94.9%).
- To 95%: properties 19 (`ShipSystem::$ammunition`, 45 declarations, blocked by locals of unknown kind at
  firing.php:2923, weapon.php:3600 and the customNexus/customTrek constructors, would do it alone; `$firingMode` 128 is
  5 kinds); returns 179; params 3,432 (2,130 never-ran params still have an uncertain argument at some site: array
  reads and other receivers' properties / untyped calls; 848 constructors/magic by design; 391 named in strings).

## Batch 26: ShipSystem::$ammunition, certain receivers (final tooling batch of the main drive)

- Re-collect (/tmp/fvtypes26): same evidence as batch 25 (9,714 functions, 11,763 properties, 64,885 write sites).
- Task 1, `ShipSystem::$ammunition` (45 declarations, now `int`). The blockers were not locals but untyped parameters of
  methods that never ran: 38 `setAmmo($firingMode, $amount)` overrides, the CombatTransporter constructor, plus restores
  and copies (firing.php:2923, HangarOps::copyFighterStateToTarget, ShipSystem::incrementMarineAmmo's ++). Hints: two
  wildcard SITE_HINTS (`'*|*::setAmmo|ammunition#*'`, `'*|*::fire|ammunition#*'`, new key form: every write of the
  property in every method of that name), 4 keep, 5 Enhancements `+= $enhCount` (int enhancement counts),
  GrapplingClaw::exchangeMarines (recv grapplingclaw, int), CombatTransporter::__construct (int). Two tool fixes were
  needed for the family to settle on int instead of int|float: a compound op or read on an object of a class no run
  instantiated (ShipSystem, Weapon) now takes the evidence of the redeclarations below it (propEv; before: unknown,
  so `+ 1` gave int|float), and the property rule's kinds() falls back to certainLocal. 51 property declarations.
  propEv also made the narrow rule see possible floats / strings / nulls at 12 call sites of typed members: one strip +
  re-apply round removed them (doesProtectFromDamage `$p3` family, Officers::isMatterMode, Weapon::hasFixedFireControl,
  BaseShip::getHyachSpecialists, MissileLauncher::getWeaponHitChanceMod, FighterMissions penalised/adjustOffensiveBonus,
  ...). Nebula::offensiveBonus oscillated (`$ob` int|float, `return $ob` for <= 0): int|float by hand, ST_SKIP.
- Task 2/3, certain receivers: certainKinds reads a typed property and calls a typed method on a receiver that is
  certainly an own class (typed parameter, certain local, typed call), not only `$this`. Apply runs to 0 (110, 25, 17, 5
  params; 3 returns). Strip + re-apply rounds to `--check` 0 (one round stripped a constructor family, 11,068 types,
  and re-applied them; net as listed). Returns barely moved (+3): the remaining 793 are mostly never-ran override
  families whose bodies return array reads, untyped calls or untyped properties (getDamage 101, stripForJson 27), not
  receivers. Param skip reasons now: uncertain argument 1,972 (was 2,130), constructor or magic 848, named in a string
  literal 391, called outside source/server 214, no call site 131, unresolved call site 53, touch-test veto 49, only
  defaults 8, missing argument 4.
- Gates: five suites green (touch: 56 targets now throw another error than recorded, was 51, all from made-up arguments
  the new param types refuse; not a failure without --strict), ai-driver 0 not ok, `php -l` clean, `--check` 0,
  touchcheck 0 over 1,892, static ship generation (to /tmp) 92 files, no warnings.
- Smoke 997000+48: 1 typing error, older than this batch: BaseShip::getStructureSystem `int|array|null` got the string
  '0' from a hit-table entry '0:Structure' (getSystemsByNameLoc splits it); and its getStructureSystemByWalk(array) is
  reached with int / null / string too. Both, and FighterFlight's override, `int|string|array|null` by hand, ST_SKIP.
  Smoke 997048+48: 0 errors (39 active, 2 finished, 7 lobby).
- Counts: params 4,833 -> 4,676 untyped (82.8% -> 83.3% typed), returns 796 -> 793 (93.6% -> 93.6%), properties 722 -> 670
  (94.9% -> 95.2%). Returns stay under 95% (176 short): the tooling has run out of certain forms; the rest is hand work,
  listed in tools/strict-types/hand-candidates.md (40 places, e.g. `getDamage($fireOrder)` 721 params in one decision).

## Batch 27: hand-typing trial (measured)

- Method: read the code and the callers, write the type on every declaration of the family by script, put the family on
  ST_SKIP (new wildcard key `'*::method'`: every class), re-apply to 0 for the knock-on, `--check` 0. Evidence
  re-collected once at the start (/tmp/fvtypes27, same as batch 26). Minutes are wall clock incl. reading, apply runs and
  fixing what the gates found; setup (collect, 6 min) and the final gates / smoke / write-up are not in them.

  | # | decision | direct | knock-on | min | types / 10 min |
  |---|----------|-------:|---------:|----:|---------------:|
  | 1 | `getDamage(?FireOrder $fireOrder)`, all 721 declarations | 721 p | 20 p | 4 | 1,850 |
  | 2 | `getDefensiveHitChangeMod` / `getDefensiveDamageMod` params: BaseShip, BaseShip, array\|OffsetCoordinate\|null, int\|float\|null, ShipSystem (the callers' declared types; Torpedo::applyPhasing passes an array $pos) | 230 p | 30 p | 6 | 433 |
  | 3 | `setAmmo(int $firingMode, int $amount)`, 43 declarations | 84 p | 0 | 3 | 280 |
  | 4 | `getSpecialAbilityValue(?array $args)` on the systems - REVERTED | 0 | 0 | 3 | 0 |
  | 5 | the 26 never-ran `fire($gamedata, $fireOrder)` -> TacGamedata, FireOrder | 52 p | 11 p, 3 props | 3 | 220 |
  | 6 | `getDamage` returns on the 101 untyped | 101 r | 0 | 9 | 112 |
  | 7 | `stripForJson` / `stripForJsonDisguised` -> stdClass, 28 untyped | 28 r | 0 | 3 | 93 |
  |   | total | 1,216 | 64 | 31 | 413 |

- Counts: params 4,676 -> 3,528 untyped (83.3% -> 87.4% typed), returns 793 -> 664 (93.6% -> 94.6%; 47 short of 95%),
  properties 670 -> 667 (95.2% -> 95.3%).
- The curve falls off steeply: decision 1 alone is 58% of the batch; after the top two the rate is ~100-300 types / 10 min
  and every remaining candidate family is 10-40 declarations. Knock-on is small (64 in all): the hand-typed members are
  mostly leaves (overrides nobody else's inference waits on).
- 4 reverted: the ShipSystem family's `$args` is ?array (its one caller, BaseShip::getSpecialAbilityValue, passes its own
  ?array), but `--check` joins the string ability names of `$ship->getSpecialAbilityValue('Jammer', ...)` call sites
  whose receiver it cannot resolve (by name, every class with the method), so the type is "contradicted". Needs a
  certain receiver at ~12 call sites, or a check exemption; not worth it for 35 params.
- 6: 86 of the 101 bodies `switch` on the firing mode with no default and can fall off the end (null; the callers treat
  it as no damage). PHP refuses an implicit return in a function with a non-void return type, so the firing suite
  failed (PsionicConcentrator modes 4/5 "4Split"/"2Split", MedGuidedMissileS mode 3 reach it). Fixed by an explicit
  `return null;` on the closing brace's line (same value, line numbers kept) and `int|float|null` on those 86 and on
  Weapon::getDamage above them; the other 15 are `int|float`. The two SW fighter ammo `: int|array` (written earlier)
  are `int` (they return the int `$warheadDamage`). Dubious code, not changed: PsionicConcentrator's split modes and
  MedGuidedMissileS's Electromagnetic mode roll no damage at all - probably a missing case.
- 2: the touch test's made-up `$target` (an array) for 11 never-ran shields now throws a TypeError where the base
  tree returned a number: listed in touch/accepted.json; touchcheck.php now skips accepted targets (1,871 of 1,892
  checked).
- Gates: five suites green, ai-driver 0 not ok, `php -l` clean, `--check` 0 (static rule 0), touchcheck 0, wire test no
  new groups, static ship generation (to /tmp) 92 files, no warnings. Smoke 998000+48: 0 errors (39 active, 1 finished,
  8 lobby).

## Batch 28: returns past 95%, forwarded constructor params (measured)

- `scripts/untyped-count.php` now counts written `mixed` / `?mixed` apart: 5 params, 19 returns, 0 properties (none
  added in this batch). Percentages below are typed-not-mixed; returns of all 12,355 functions (the old measure) and,
  in brackets, of the 8,647 that can take a return type (constructors / destructors / __clone cannot).
- Evidence re-collected once (/tmp/fvtypes28; 9,714 functions, 11,763 properties, 64,885 write sites, as batch 27).
  Hand types written by a small family script (every untyped declaration of the method, by name), apply runs to 0
  for the knock-on (4 params), `--check` 0.

  | # | decision | direct | min |
  |---|----------|-------:|----:|
  | 1 | untyped-count: mixed apart | tool | 4 |
  | 2 | `getDefensiveHitChangeMod` / `getDefensiveDamageMod` returns `int|float` (shield output +/- outputMod, `max()`, `ceil()/2`, literals; the DefensiveSystem interface too) | 19 r | 5 |
  | 3 | `testCritical` returns `array` (passes `$crits` on or returns the parent's); untyped override params BaseShip, array, int|float as ShipSystem's | 10 r, 21 p | 3 |
  | 4 | `getInterceptionMod` returns `int|float` (`max(0, ..) * 5`, `/2`, `*2`, dice * intercept * 5); `$intercepted` FireOrder as Weapon's | 9 r, 8 p | 3 |
  | 5 | `rollPulses` returns `int|float`, params int|float|null, int|float, int|float as the 19 typed siblings' (AIView and Weapon::fire pass the same to all) | 13 r, 36 p | 3 |
  | 6 | `getPulses`: Pulse / GravitonPulsar / PulseAccelerator `int|float|null` (the two switches can fall off the end: explicit `return null;` on the closing brace's line, same value), the 3 ammo / test ones `int|float`; `$turn` int|float|null | 6 r, 12 p | 4 |
  | 7 | `getExtraPulses` (2 r, 28 p) and `calculateRangePenalty` (6 r, 3 p) `int|float` | 8 r, 31 p | 3 |
  | 8 | tools/strict-types/ctor-forward.php: constructor params forwarded verbatim to parent::__construct (README "Batch 28") | 622 p | 12 |
  |   | total | 65 r, 730 p (+4 knock-on) | 37 |

- 8: one round (no chains), 622 params: weapon / system constructors (`$armour` etc. take Weapon's / ShipSystem's
  types, e.g. `int|float|array` for `$armour`), 236 on criticals (Critical's int / string / int|float), ship classes'
  `$id, $userid, $name, $slot`. `--check` then failed 40 (static rule only, 0 by evidence): critical constructors called
  with `$ship->id` / `$system->id` (?int properties) and nullable turns. Widened by hand to `?int` / `int|float|null`
  (as DisengagedFighter already was): the parent still refuses null, so those calls failed before too; the wider
  child type is what the static rule can prove, not a new path. `--check` 0 after.
- Removed the stale SITE_HINT `BaseShip::stripForJsonDisguised|name#1` (batch 27's stdClass return of stripForJson
  made `$disguised` a certain stdClass, so the write resolves without it; apply writes the same).
- Counts: params 3,528 -> 2,794 untyped (87.4% -> 90.0%), returns 664 -> 599 (94.5% -> 95.0%; 92.1% -> 92.9% of
  those that can take one), properties 667 -> 667 (95.3%). Mixed unchanged (5 / 19 / 0).
- Likely bugs, not changed: InterceptorMkI and FlakArray2 `getDefensiveHitChangeMod` do `$output -= $this->outputMod`
  where every shield does `+=` ("outputMod itself is negative"): an OutputReduced critical would raise their
  defensive bonus. GravitonPulsar::getPulses gives no pulses (null) above boost level 2 and PulseAccelerator above 3
  turns loaded (no default case).
- Untypable by an honest union under 4 members (left untyped): `getSpecialAbilityValue` returns (5; bool / int / array /
  null per ability), `ShipSystem::$firingMode` (128 declarations, 5 kinds), `$output` (20, 6 kinds), `$outputDisplay`
  (6, 6 kinds). Constructors still untyped: 268 (positions 1 / 2 of weapon constructors, written before the parent
  call: next batch's ctor-forward extension, hand-candidates "Next" A).
- Gates: five suites green (touch 57 targets throw another error than recorded, the same 57 before this batch),
  ai-driver 0 not ok, `php -l` clean, `--check` 0 (static rule 0), touchcheck 0 over 1,871 of 1,892, wire test no new
  groups, static ship generation (to /tmp) 92 files, no warnings. Smoke 999000+48: 0 typing errors (41 active,
  3 finished, 4 lobby).
- Next: hand-candidates.md "Next" A-E (A, the ctor-forward extension for `if ($p == 0) $p = N;`, is ~200 params).

## Batch 29: guarded constructor forwards, method forwards, the interception / shield / damage-hook families (measured)

- Evidence re-collected once (/tmp/fvtypes29; 9,714 functions, 11,763 properties, 64,885 write sites, as batch 28).
  Hand types written by a small family script (each untyped param of every declaration of the method, by position;
  line endings kept), families put on ST_SKIP, apply runs to 0 for the knock-on (2 params), `--check` 0.

  | # | decision | direct | min |
  |---|----------|-------:|----:|
  | 1 | ctor-forward.php: a top-level `if ($p == 0) $p = <int/float literal>;` guard before the parent call is allowed (the literal must fit the parent's type) | 194 p | 7 |
  | 2 | `canInterceptAtAll` / `canFreeInterceptShot`: the callers' declared types (Firing::isLegalIntercept: ?TacGamedata, FireOrder, getShipById ?BaseShip x3, getSystemById ?ShipSystem; the meteor defence passes a ?FireOrder, firing.php:263 a null shooter / weapon); returns bool (Weapon's returned `true`) | 74 p, 2 r | 6 |
  | 3 | shields: `doesProtectFromDamage` (ShipSystem's params; returns int\|float), `absorbDamage` (DiffuserTendril / ThirdspaceShield's: BaseShip, int\|float, ?int ids), `doProtect` (?BaseShip shooter, ?ShipSystem protected, int\|float damage / armour; ShipSystem's return int\|array, TrekShieldProjection returns 0 when cloaked) | 64 p, 5 r | 7 |
  | 4 | `onDamagedSystem`: the untyped overrides as Weapon's (BaseShip, ShipSystem, int\|float, int\|float, TacGamedata, FireOrder); Weapon's returns void | 41 p, 1 r | 3 |
  | 5 | `ammoExplosion` (BaseShip, TacGamedata, int: the int rackExplosionDamage, int\|float roll: Dice::d), `getPrice(BaseShip $unit): int` (the int enhancementPrice), `calculateHitBase` overrides ?TacGamedata, FireOrder | 65 p, 1 r | 5 |
  | 6 | ctor-forward.php `--methods`: a param passed verbatim to `parent::sameMethod(...)` (a top-level statement, `return parent::m(..)` or `$x = parent::m(..)`) takes the ancestor's type; skipped when an interface (own or built-in) declares the method, or a descendant override has a narrower typed param there | 17 p | 9 |
  |   | total | 455 p written (24 of them in `/* */` blocks: 431 counted) + 2 knock-on, 9 r (1 in a comment) | 37 |

- 1: the guard turns any `== 0` value (0, 0.0, null, false, "0") into the literal. A typed param now refuses null /
  false / "0" where the guard used to replace them: no call site passes one (grep of every `new X(.., null|false|'0', ..)`
  shape; evidence and the static rule agree, `--check` 0). The 8 int ones are where the parent is int (Torpedo family).
- 6 is small (17): most overrides that forward to the parent were already typed by evidence or by hand.
- The family script matched 6 declarations inside `/* */` blocks (commented-out PlasmaStream / DualPlasmaStream
  onDamagedSystem, calculateHitBase x3, a canFreeInterceptShot): dead text, typed like the live ones, left as is. A
  family tool should work on the AST (as ctor-forward does) to skip them. The LSP checks matter: PHP checks a signature against the nearest
  ancestor's, so an untyped middle class could have allowed a narrower type below it.
- Touch: 5 entries in accepted.json: the three ammoExplosion targets (made-up Closure `$roll`; they threw before too),
  TrekShieldProjectionKelly::doProtect (made-up array `$target`; the parent's BaseShip), and
  AmmoMissileRackS::setHomingState, whose snapshot holds an spl_object_id key: the ammoExplosion targets before it in the
  same worker now throw at entry and allocate fewer objects, so the id shifts (no behaviour change). A touch harness that
  normalises object ids would remove that brittleness.
- Counts: params 2,794 -> 2,363 untyped (90.0% -> 91.6% typed), returns 599 -> 591 (95.0% -> 95.1% of all; 92.9% of
  those that can take one), properties 667 -> 667 (95.3%). Mixed unchanged (5 / 19 / 0).
- Likely bugs, not changed: TrekShieldProjection / TrekShieldProjectionKelly::doProtect return 0 when cloaked, and
  ShipSystem::assignDamageReturnOverkill then reads `$effectOfProtection['dmg']` / `['armor']` of an int (null damage and
  armour, with a warning); probably unreachable, since doesProtectFromDamage returns 0 when cloaked so the shield is not
  picked. TrekShieldProjection::criticalPhaseEffects tests `$toReplenish != 0` where `$toReplenish` is only set when a
  projector is active (undefined-variable warning otherwise; the "shield falls" branch is commented out).
- Untypable / left: `getSpecialAbilityValue` (35 params, 5 returns; batch 27's --check problem), `ShipSystem::$firingMode`
  (128, 5 kinds), `$output` (20, 6 kinds), `$outputDisplay` (6), Weapon::calculateHitBase's return (it returns
  calculateHitBaseRam()'s value, so not void). Constructors still untyped: ~208 params in 63 declarations (writes other
  than the guard, no parent call, parents untyped, 27 parentless: rules, ChatMessage, DBManager).
- Gates: five suites green (touch: 65 targets throw another error than recorded, 57 before plus the 8 new made-up-argument
  TypeErrors; 5 accepted as above), ai-driver 0 not ok, `php -l` clean, `--check` 0 (static rule 0 after the ammoExplosion
  `$roll` became int|float: Dice::d returns int|float), touchcheck 0 over 1,869 of 1,892, wire test no new groups, static
  ship generation (to /tmp) 92 files, no warnings. Smoke 999100+48: 0 typing errors (37 active, 3 finished, 8 lobby).
- Next: hand-candidates.md "Next" A-E (batch 30).

## Batch 30: AST family tools, commented-out signatures put back, getSpecialAbilityValue (measured)

- Evidence re-collected once (/tmp/fvtypes30; 9,714 functions, 11,763 properties, 64,885 write sites, as batch 29).
  Fresh evidence contradicted two older types (not this batch's): `HangarOps::boxesPerCraftForClass` gets a null class
  name (HangarOps.php:6299; its `!is_string` guard returns 1) and `KirishiacOrbital::getOrbitalWeapon` returns null:
  stripped and re-applied as `?string` / `?ShipSystem`.
- Batch 29's regex family script typed 6 signatures in `/* */` blocks, and batch 27's `getDamage` script 23 more in
  comments (`?FireOrder` in commented-out getDamage lines). tools/strict-types/comments.php compares every comment
  token with tools/strict-types/base and put the 29 back (`--fix`); 0 INS left. Comments are not counted by
  untyped-count, so no count changed. All family tools are AST-based now (README "Batch 30").

  | # | decision / tool | direct | min |
  |---|-----------------|-------:|----:|
  | 1 | comments.php: the comment guard; 29 commented-out signatures put back | 0 | 6 |
  | 2 | consensus.php: untyped override params whose whole family agrees (every ancestor declaration typed, one type on every typed declaration, never written, no type-sensitive scalar use) | 34 p | 7 |
  | 3 | passthrough.php: params passed to a certain typed callee in a call that always runs (strict files; never written; LSP checks); round 2 follows calls in unconditional parts of the statements (ptCalls) | 117 p | 9 |
  | 4 | `getSpecialAbilityValue` (SpecialAbility family): `?array $args` (BaseShip::getSpecialAbilityValue passes its `?array $args = null`, the only caller). --check had joined BaseShip's string ability names into the family from unknown receivers: new call-site unknown-receiver rule (a site's sure kinds join a same-named method only when they share a kind group with its evidence; ST_NO_UR_CALL) | 35 p | 6 |
  | 5 | private methods are not reached through unknown receivers (ST_NO_PRIV): `$target->getHitSection(..)` had blocked ProximityMine's private getHitSection, typed by passthrough | 0 (gate) | 3 |
  | 6 | familytype.php (hand family typing on the AST): `applyCooldown` TacGamedata (HvyGraviticBolt ?TacGamedata: its fireDefensively(?TacGamedata) calls it), `whileDocked` BaseShip (HangarOps passes a FighterFlight), `getSystemArmourStandard` dead (no caller): getSystemArmourBase's types, `: int` | 24 p, 3 r | 6 |
  | 7 | ctor-why.php (diagnostic), landscape.php (untyped params by name / position) | tool | 3 |
  |   | apply knock-on | 4 p, 1 r, 19 props | |
  |   | total | 214 p, 4 r, 19 props | 40 |

- 3: the argument is behaviour: in a strict file, a value that got past that call already met the callee's type, so
  typing the param moves the same TypeError a few lines earlier; a coercive outer caller's convertible scalar is now
  converted at the boundary instead of failing at the callee. `float` without `int` is skipped (an int would be
  converted earlier). 79 + 38 (ptCalls) params; AI helpers, Officers, HangarOps, Manager::submitShipsForPlayer.
- Touch: 6 accepted (TrekShieldProjection(Kelly)::setCritical made-up null Critical; the three dead
  getSystemArmourStandard made-up array; Movement::getJumpOutVortex's same TypeError now at entry).
- Counts: params 2,363 -> 2,149 untyped (91.6% -> 92.3% typed), returns 591 -> 587 (95.1% of all; 92.9% -> 93.0% of
  those that can take one), properties 667 -> 648 (95.3% -> 95.4%). Mixed unchanged (5 / 19 / 0).
- Bugs added to KNOWN_BUGS.md: the dead getSystemArmourStandard overrides (matter.php:403, 483, customNexus.php:4955),
  boxesPerCraftForClass's null class name / getOrbitalWeapon's null.
- What is left (apply's skip reasons for the params with no evidence): uncertain argument 1,340, named in a string
  literal 226, called outside source/server 211, no call site 94, constructors / magic 65, touch veto 46, unresolved
  site 25. Constructors (ctor-why): 27 parentless, 27 in coercive files, 16 not forwarded plainly, 4 other.
- Untypable by an honest union under 4 members (left): `getSpecialAbilityValue` returns (5), `ShipSystem::$firingMode`
  (128), `$output` (20), `$outputDisplay` (6), Weapon::calculateHitBase's return.
- Gates: five suites green (touch: 79 targets throw another error than recorded, 73 before plus the 6 accepted
  made-up-argument TypeErrors; all match), ai-driver 0 not ok, `php -l` clean, `--check` 0 (static rule 0), touchcheck
  0 over 1,864 of 1,892, comments.php 0 INS, wire test no new groups, static ship generation (to /tmp) 92 files, no
  warnings. Smoke 999200+48: 0 typing errors (42 active, 6 lobby).
- Ceiling: honest unions can reach roughly 96-97% of params without `mixed`; the rest is code with no caller or no
  certain caller (never-run handlers, dead overrides, request data, callbacks named in strings) where a type is a guess,
  plus the few genuinely mixed members (ability values, firingMode / output). 100% only counting `mixed` there.
- Next: hand-candidates.md "Next" A-E (batch 31): a return pass-through tool and a property tool first.

## Batch 31: hand constructors, changeFiringMode, customEscalation.php strict (measured)

- Evidence re-collected once (/tmp/fvtypes31; 9,714 functions, 11,763 properties, 64,885 write sites, as batch 30).
  The apply loop typed 0 on its own (no knock-on from fresh evidence).

  | # | decision / tool | direct | min |
  |---|-----------------|-------:|----:|
  | 1 | customEscalation.php: `json_encode("before loop", true)` / `("after loop", true)` -> no flag (the `true` was JSON_HEX_TAG; output byte-identical, checked for both strings), then strict.php `--add` | 1 file | 4 |
  | 2 | ctor-forward.php on the now strict customEscalation.php | 15 p | 2 |
  | 3 | parentless constructors from their `new` sites: DBManager `?string $host, int $port, string $database, ?string $username, ?string $password, bool $testMode` (strict file: mysqli_connect takes ?string / ?int, mysqli_select_db a string; the three Manager connects and replayHarness); ChatMessage `int, int, string, int, string, string` (chat table bind_result: int columns, varchar / text / datetime strings); AIView `string $level` (AIConfig::seatLevel, DEFAULT_LEVEL); DesperateRule int, FleetTestRule int, LadderRule bool (GameRules' casts) | 16 p | 10 |
  | 4 | the rules built from decoded JSON: TerrainDriftRule `$data`, DustAndMeteorsRule `$dust, $meteors`, TerrainLayoutRule `$name, $units`, DustZoneRule `$spans`: `mixed` (any JSON kind; the bodies cast or check is_array) | 6 mixed | 2 |
  | 5 | `$nrOfShots` (NexusFighterArray, NexusMauler, BSGHypergun) and NexusFighterArray `$damagebonus`: the first statement stores it in a typed property of a strict file (defaultShots / damagebonus `int|float`) | 4 p | 3 |
  | 6 | `changeFiringMode` (7 declarations, familytype.php): `int|string|null`. Evidence int only (2.97 M calls), but --check's static rule sees int/null/string at weapon.php:838 (`$this->changeFiringMode($this->firingMode)`; some weapons declare `$firingMode = 'AoE'` / 'Intercept' / 'Ballistic'). ST_SKIP `*::changefiringmode` | 7 p | 5 |
  | 7 | touch: 6 accepted (DesperateRule ctor made-up array, its jsonSerialize; LadderRule ctor / jsonSerialize / ladder: made-up int 1 now converted to true in the coercive file; ChatMessage ctor made-up ints for the strings) | gate | 5 |
  |   | total | 42 p + 6 mixed, 1 strict file | 31 |

- Not done (time): A's return pass-through and property tools, C's getBoostLevel pairs, the 46 touch-veto params
  (hand-candidates.md "Next").
- Counts: params 2,149 -> 2,101 untyped (92.3% -> 92.5% typed, not mixed), mixed params 5 -> 11; returns 587 (93.0% of
  those that can take one), mixed 19; properties 648 (95.4%), mixed 0. Strict files 2,871 -> 2,872 of 2,914.
- KNOWN_BUGS: the customEscalation json_encode entry removed (fixed); added the unused / dead constructor params
  (AdvParticleBlastGun's second arc, Enveloper's `$aftFacing`, the never-built MultiBombRack / MultiDefenseLauncher /
  Enveloper, the commented-out 4-argument `new BSGHypergun`).
- Untypable by an honest union under 4 members (unchanged): `getSpecialAbilityValue` returns, `ShipSystem::$firingMode`,
  `$output`, `$outputDisplay`, Weapon::calculateHitBase's return; plus the JSON-fed rule constructors, now `mixed`.
- Gates: five suites green (touch: 79 with another error than recorded, all match), ai-driver 0 not ok, `php -l`
  clean, `--check` 0 (static rule 0), touchcheck 0 over 1,858 of 1,892, comments.php unchanged from HEAD (the Manager.php
  / AIView hand-edit notes, no INS), wire test no new groups, static ship generation (to /tmp) 92 files, smoke
  999300+48: 0 typing errors (36 active, 2 finished, 10 lobby).
- Ceiling: unchanged, roughly 96-97% of params without `mixed`. The remaining parentless / dead constructors and the
  never-run handlers are guesses; the tools (return pass-through, property) are still the next lever.

## Dead code deletion 1 (2026-12-19)

- From the dead-code scan (tools/dead-code/, scanned at abaf34f8b; re-checked against 4cc04666f): 2,505 lines deleted
  in 45 files, on the AST (tools/dead-code/delete.php; commented-out code never touched; lists kept as
  tools/dead-code/{private,methods,props}.tsv):
  - 10 dead files, 1,155 lines: dualWeapon.php and duoWeapon.php (wholly commented out), the six `_old` ship
    duplicates autoload.sh excludes (Balvarus, Altarus, kirishiacLordship, kirishiacWarrior, ChoukaRaiderHeresy,
    ChoukaRaiderOathbreaker), CylonBasestar_old.php (excluded by the same `*_old.php` rule), customs/layoutTest.php.
    The classmap regenerated byte-identical (none was in it); autoload.sh's layoutTest exclusion removed.
  - 3 private members, 29 lines: DBManager::getEnhencementsForShip (its one call is in the commented-out backup of the
    old getSystemDataForShips), WarriorRam::findThisFighter, RepeaterGun::$previousHit.
  - 54 methods (50 names), 726 lines: every one re-checked (no reference by name in PHP code or strings, the TS client,
    tests, the legacy JS, SQL / JSON / config; only comments mention some; one declaration each, or a family all
    listed; getSystemArmourStandard's fourth declaration, matter.php:802, is commented out). None skipped.
  - 595 properties, 595 lines: animationWidth 183, trailLength 174, projectilespeed 160, enhancementName 48,
    animationExplosionType 14, explosionColor 6, animationWidthArray 4, animationColor2 3, Mathlib::$hexSideLenght
    (its one read is in a commented-out method), FtrPetals::$petalsDone, GraviticMine::$alreadyGravMined. No live
    declaration of these names is left; the TS client reads none of them (source/public/client-ts, tests/client).
- The same deletion on aava-php-base-casts (cda3e6302); base.sh REF points at it and now also extracts
  source/autoload.php. All five suites re-recorded from the new base tree; tools/dead-code/snapdiff.php (unpacks the
  class fixtures, drops the named keys, diffs the rest) shows only:
  - classes/: the removed keys (animationWidth 3,136, trailLength 2,496, projectilespeed 2,282, animationExplosionType
    180, explosionColor 98, animationColor2 3), plus the 9 deleted `_old` / layoutTest classes in their 5 directories;
  - gamedata/: only those 9 classes (the gamedata replies never carried the animation keys: stripForJson);
  - run (games) and firing: no byte changed;
  - touch: the 47 targets of deleted methods gone (and their touched.json entries); targets.json regenerated
    (touch-targets.php over the base tree with /tmp/fvtypes-touch/types.json): only those 47 targets and 10 skipped
    entries (DB methods, CylonBasestar_old) gone, plus Ammo::jsonSerialize as a new target (Ammo's JsonSerializable is
    from batch 20, after the targets were made). Two accepted.json entries re-taken for shifted lines / object ids:
    Officers::firingSpentAbility's TypeError message (line 4235 -> 4229) and AmmoMissileRackS::setHomingState's
    spl_object_id-keyed hash; the SingularityCore messages differ only by line number.
- Wire: the corpus rebuilt; no new mismatch groups (3 groups / 12, 2,737 classes, 2,740 blueprints).
- KNOWN_BUGS: removed dualWeapon / duoWeapon::setDamages, the dead getSystemArmourStandard entry, layoutTest and the
  7 `_old` copies.
- Not deleted (by decision): commented-out code (tier 1, ~2,000 blocks), tier 3, any ship or system class.
- tools/strict-types/assign.php: 26 SITE_HINTS `line` values moved with the deleted lines (apply.php names each; the
  hints still apply).
- Counts (`scripts/untyped-count.php --all`): files 2,914 -> 2,904, strict 2,872 -> 2,863; untyped params 2,101 ->
  2,037 (92.5% -> 92.7%), missing returns 587 -> 569, untyped properties 648 -> 641 (95.4% -> 95.2%: most deleted
  properties were typed).
- Gates: five suites green (touch 2,252 targets, 78 with another error than recorded, all match), ai-driver 0 not ok,
  `php -l` clean, touchcheck 0 over 1,825 of 1,856, comments.php the same four hand-edit entries (no INS), wire no
  new groups, static ship generation (to /tmp) 92 files, no warnings, smoke 999400+48: 0 errors, no game died (37
  active, 4 finished, 7 lobby). `--check` (fresh evidence /tmp/fvtypes32): static rule 0, but 8 evidence
  contradictions: the 7 `changeFiringMode` declarations (`int|string|null`, seen also bool / array) and
  AIView::sustainRefuses p2 (`?int`, seen string). Not from this deletion: HEAD 1d57b5195 without it gives the same 8
  with the same evidence. Open for batch 32.

## Batch 32: the --check contradictions, smoke games as evidence, the dead-code rescan

- The 8 open `--check` contradictions (7 `changeFiringMode`, `AIView::sustainRefuses` p2). The evidence was int only; the
  bool / array came from the static rule (new `ST_WHY=<id part>` lists the joined sites): three `FireOrder::$firingMode`
  write sites it could not judge, joined through `$weapon->changeFiringMode($fire->firingMode)`. Three SITE_HINTS
  (assign.php): TacGamedata::hideSystemFireOrders (`array_search`'s false is replaced in the `if` below it;
  firingModes' keys are ints), Firing::getGateSignalBlock (`getGateMaxHold()` = `max(1, int)`), BaseShip::
  remapChameleonFireOrders (`clampChameleonFiringMode` returns the order's own mode or 1: keep). With them the
  `FireOrder` and weapon `$firingMode` families type `int|string|null` (129 properties: hand-candidates item 33, the
  128-declaration family). Strip + re-apply widened sustainRefuses p2, LightningArray::isSingleShotMode,
  MedLightningArrayFtr::craftRequired / getProfile p0 to `int|string|null` and Weapon::firedUsingMode's return.
- Smoke games as type evidence: collect.sh `FV_COLLECT_SMOKE=<n>` (README batch 32). Collect with 24 games (0-23, 4
  jobs, hold 20000): 13 min in all, no game died, container memory never under 4 GB free; 9,714 -> 10,005 functions
  with evidence (+291), 65,093 write sites. The apply / strip loop then typed (net, by the counts): about 349 params,
  68 returns, 26 properties. --check needed 4 strip rounds (static-rule widenings: getMinTurnDeployedSlot /
  getMinTurnPlacedSlot nullable, FleetComposer::spent / Officers::rowPrice / the Enhancements officer prices
  int|float, HyachComputer::$ioBFCP ...).
- What the smoke types broke and the gates caught:
  - touch: 9 made-up arguments now TypeErrors and 6 coerced (touchcheck): all checked against the real callers and
    accepted in accepted.json ("batch 32 (smoke evidence)"); HangarOps::pickRailToDestroy's `ShipSystem` return was
    wrong (it returns null when no rail is left; the caller checks): `?ShipSystem` by hand.
  - the uninstrumented smoke round (0+48): 3 TypeErrors in games 12 and 26: BoardingDecider::note / blocked / mission
    and BoardingRules::blockedReason took `int` section / location from smoke evidence, but attachSection returns ?int,
    note() is called with `($hostId !== null) ? null : ..` and every body handles null: `?int` by hand (ST_SKIP). Tool
    gap: the static rule counts only a CERTAIN null at a call site, so a ternary with a null arm does not widen a
    parameter; evidence from a few games can then miss the null. Re-run 12 and 26: no TypeError.
- Hand: the private boost pairs (hand-candidates C): HvyGraviticBolt, NexusPlasmaChargeThrust, NexusChargedPlasmaGun,
  NexusHeavyChargedPlasmaGun `getBoostLevel` / `getExtraDicebyBoostlevel` / `getCurDamage` take `int|float|string|null
  $turn` (as NexusPlasmaCharge's; FireOrder::$turn and TacGamedata::$currentTurn reach them), getBoostLevel returns
  `int|float` (`+=` PowerManagementEntry::$amount): 8 params, 3 returns. The customNexus.php:8090 declaration is
  inside a comment: left.
- apply.php: `ST_TOUCH_VETO_LIST=<file>` lists the touch-vetoed params (the 46 not yet worked).
- Dead-code rescan (tools/dead-code/scan.php on this tree, old evidence vs new): old = the first scan's (suites + 6 of
  18 smoke games, 9,846 functions), new = /tmp/fvtypes32b (suites + 24 smoke games, 10,005). Tier 1 unchanged (2,022
  items, 8,240 lines: commented-out code, kept by decision), tier 2 unchanged (2: DBManager::shouldBeInGameLobby,
  Ammo::setAmount), tier 3 12 -> 11 (BoardingRules::callable ran in a smoke game). The smoke games confirm the list
  rather than shrink it. Nothing deleted.
- KNOWN_BUGS: NexusChargedPlasmaGun::getBoostLevel always 0 (its boost sum is commented out, the gun is boostable); the
  intermittent validateExtendedTurn tripwire seen once in game 26.
- Counts (`scripts/untyped-count.php --all`): untyped params 2,037 -> 1,676 (92.7% -> 94.0% typed, not mixed), missing
  returns 569 -> 497 (93.2% -> 94.0% of those that can take one), untyped properties 641 -> 486 (95.2% -> 96.4%);
  mixed unchanged (11 params, 19 returns); strict files 2,863 of 2,904 (unchanged).
- Gates: five suites green (touch 2,252 targets, 104 with another error than recorded, all match), ai-driver 0 not ok,
  `php -l` clean, `--check` 0 (static rule 0) against /tmp/fvtypes32b, touchcheck 0 over 1,810 of 1,856,
  comments.php unchanged from HEAD (the 4 hand-edit entries), wire no new groups (3 / 12), static ship generation
  (to /tmp) 92 files, no warnings; smoke 0+48 after the BoardingDecider fix: games 12 and 26 replayed clean.

## Batch 33: the possible-null rule (measured, opt-in), the smoke lobby fix, smoke games 24-47 as evidence

- Possible null at a call site (batch 32's BoardingDecider gap): assign.php `maybe()` makes the narrow rule's sure kinds
  carry a null that MAY come (a ternary / `??` / match with a null arm and an unknown arm, a local or param with a null
  assignment or a nullable type next to unknown writes; `ST_MAYNULL_CALLS=1` adds an own call returning ?T), as batch
  19's mayFloat does for floats. Measured `--check` against /tmp/fvtypes33: with it, 716 params and 19 returns would
  widen to nullable (with the ?T calls: 1,139 params / 42 returns; those are mostly `getShipById`-style lookups whose
  callers check, e.g. AIView::hasMoved / healthLeft p0). The widening is too large for one batch's strip / re-apply
  loop in the time box, so the rule is OPT-IN (`ST_MAYNULL=1`) for now: `--check` stays 0 without it. Samples it
  flags: Weapon::getSystemArmourAdaptive / getSystemArmourBase p2 TacGamedata (getSystemArmourComplete passes its
  `?TacGamedata`), the asteroid / moon constructors' `$slot` p3 (BuyingGamePhase), Weapon::notActuallyHexTargeted p0,
  the plasma bolters' getDamageMod return (int|float|null), AISeats::seat / AIConfig::seatLevel returns.
- Smoke lobby fix (the user's idea): smoke.php's human slots get a 50,000-point limit (the largest refused random
  fleet in the earlier rounds was 45,750: a single kirishiacCitadel at 30,000 or a 6-craft flight); the fleets are
  still built for the drawn points (same composer / picker calls, same RNG draws), so fleet sizes are unchanged; the
  CPU slot keeps the drawn points (autoComposeCpuSlot composes to the slot's limit).
- Evidence: collect.sh with FV_COLLECT_SMOKE=24 FV_COLLECT_SMOKE_FIRST=24 into /tmp/fvtypes33 (the evidence games were
  played with an interim fleet-trimming fix, since replaced by the slot limit): 24 games, all ACTIVE (none in the lobby),
  10,025 functions with evidence. Apply runs to 0 + passthrough (2 params) + consensus / ctor-forward (0): +46
  params, +18 returns. `--check` needed 2 strips (static rule, unknown write sites): ShipSystem::$individualNotesTransfer
  (ShipPayload.php:319) and HyachComputer::$allocatedBFCP (baseSystems.php:13291): both now untyped (+2 properties).
- Touch: 2 made-up arguments now TypeErrors, accepted ("batch 33"): AIView::boardWork p2 (array; boardShot passes the
  unit), EdfNetLinks::walk p0 (float; corridorCandidates and walk pass hexes).
- Held-out uninstrumented smoke round 200+48 (6 jobs): 48 games, 0 in the lobby (42 ACTIVE, 6 FINISHED; the batch-32
  rounds had 8-12 of 48 stuck as too expensive), 0 typing errors; avg 3.63 units a fleet (batch 32's 0+48: 3.47, other
  game numbers). Only the known intermittent validateExtendedTurn tripwire (game 200, KNOWN_BUGS batch 32).
- KNOWN_BUGS: nothing new.
- Counts (`scripts/untyped-count.php --all`): untyped params 1,676 -> 1,630 (94.0% -> 94.1%), missing returns 497 -> 479
  (94.0% -> 94.2% of those that can take one), untyped properties 486 -> 488 (96.4%); mixed unchanged (11 / 19);
  strict files 2,863 of 2,904.
- Gates: five suites green (touch: 2 accepted, all match), ai-driver 0 not ok, `php -l` clean, `--check` 0 (static
  rule 0) against /tmp/fvtypes33, touchcheck 0 over 1,808 of 1,856, comments.php unchanged from HEAD, wire no new
  groups (3 / 12), static ship generation (to /tmp) 92 files, no warnings, held-out smoke 0 typing errors.
- Time: about 35 minutes (the 24-game collect ~13 min, the held-out round ~7 min).

## Batch 34: the possible-null widening, measured on 48 games (not applied: time box)

- Evidence: collect.sh with FV_COLLECT_SMOKE=48 FV_COLLECT_SMOKE_FIRST=0 into /tmp/fvtypes34: 29 minutes (the 48 games
  alone ~22 min at 4 jobs, about twice batch 33's estimate), no game died, 10,129 functions with evidence (batch 33:
  10,025). One runtime error in game 40 (TrekMediumDisabler at a fighter, KNOWN_BUGS item already listed).
- `--check` with ST_MAYNULL on, against it (35 s a run): static rule 716 params / 20 returns, 704 evidence lines with a
  joined null (the same widenings seen through the evidence join), 0 properties. As batch 33 measured.
- Hand types on ST_SKIP that the rule flags (a strip would remove them and apply would not write them back, so they
  must be widened by hand BEFORE the first strip): `*::rollPulses` p1 and `*::getPulses` p0 (weapon.php:2765 and the
  pulse callers pass int|float|null), `*::doesProtectFromDamage` p0 / p3 (FighterFlight.php:890), `*::canInterceptAtAll`
  p0 / p1 / p3 / p4 (firing.php:263 / 1800, specialWeapons.php:3720), `*::getInterceptionMod` p1 (InterceptModel.php:206)
  and in the same family p0 (matter.php:603, customBSG.php:595, customNexus.php:1999), `*::applyCooldown` p0
  (gravitic.php:136 / 305, particle.php:876 / 1012), BaseShip::doGetHitSectionPos p0 (fighter.php:358); families with an
  ST_SKIP member: BoardingDecider::note p2 (BoardingDecider.php:397, ShipDecider.php:225), MovementOrder::__construct p1
  (ShipPayload.php:61) / p11 (CombatPivotDecider.php:259).
- ST_MAYNULL_CALLS: +449 params / +23 returns over ST_MAYNULL alone (1,142 / 43). Sample of 20 extra sites
  (every 22nd): in most the caller has already excluded null before the call (Officers.php:4912 and baseSystems.php:1126
  `if (!$ship ...) return;`, Officers.php:2371 `if ($reactor === null) return;`, baseSystems.php:10242 `if ($reason ===
  null) return;`) or passes a value that cannot be null there (the attach code's `$target` / `$shooter`, the phase
  loops' `$gd`, `$latestgameData`); the rule has no flow narrowing, so it reads the callee's ?T return as a null that
  reaches the call. The methods do not really get null: decision KEEP IT OFF (widening them would only hide the types).
- Not done (time box): the strip / re-apply loop, the default flip, the gates and the held-out smoke round; nothing in
  source/server changed. /tmp/fvtypes34/types.json is kept (the instrumented copy and dumps removed) for the next
  batch. The assign.php flip (`getenv('ST_MAYNULL') !== '0'`) was tried and reverted so `--check`
  stays 0 at HEAD.
- KNOWN_BUGS: nothing new.
- Counts unchanged from batch 33.
- Time: about 35 minutes (collect 29, check runs and the sample 4, notes 2); the rest of the box could not hold the loop,
  the gates and a 7-minute smoke round. Next time: use the batch-33 evidence size
  (24 games) or start the collect in the previous batch: 48 games and the loop do not fit in 45 minutes.

## Batch 35: the possible-null widening applied, ST_MAYNULL on by default (lab instance)

- Ran in the LAB instance (`fvlab-php-1`, worktree at /usr/src/current). First commit: smoke.sh takes `FV_PHP_CONTAINER`
  (default `fvlab-php-1`), `FV_SMOKE_SUBDIR` empty by default; READMEs and usage lines name the lab container.
- Evidence: batch 34's /tmp/fvtypes34/types.json (48 games + suites) holds no absolute paths, so no remap was needed.
  `--check` without ST_MAYNULL on it was NOT 0 but 1: JumpEngine::getVortexRechargeLoad p0 (seen null: firing.php:567
  passes `$gamedata->turn`); widened with the rest.
- Hand widening before the first strip (84 declarations + 2 by hand): rollPulses p1, getPulses p0, doesProtectFromDamage
  p0 / p3, canInterceptAtAll p0 / p1 / p3 / p4, getInterceptionMod p0 / p1, applyCooldown p0, doGetHitSectionPos p0 in
  every declaration; BoardingDecider::note p2 `?BaseShip`; MovementOrder::__construct p1 `?string`, p11 `+null`. Most were
  SEEN null at runtime in the evidence; fighter.php:358 and BoardingDecider.php:397 are rule false positives (the null is
  excluded by an if before the call), widened anyway.
- assign.php maybe(): ST_MAYNULL on unless `ST_MAYNULL=0`; ST_MAYNULL_CALLS stays off.
- The loop: strip / re-apply (apply to 0, passthrough, consensus, ctor-forward --methods, apply) 3 rounds, `--check`
  716 -> 646 -> 444 -> 214 -> 75 -> 56: each round goes one call level deeper (a param widened to ?T makes its callees'
  arguments possibly null; a ?TacGamedata walked down the whole damage chain: doDamage p6, beforeDamagedSystem p4,
  getOverkillSystem p4, addCritical p2 ...). A round takes ~7 min (each strips ~15,000 types in ~2,800 files), so the rest
  was done by widening the flagged null-only params directly in every declaration of the method (check 35 s, 4 passes:
  56 -> 32 -> 24 -> 13) plus BaseShip / MediumShip / DamageEntry / PlayerSlot constructors by hand.
- LESSON: the strip rounds also NARROWED types: apply rewrote stripped families from evidence alone and lost HEAD's wider
  hand / family-tool types (Weapon::getDamageMod p2 `int|float|BaseShip|null` -> `?BaseShip`, ShipSystem::__construct
  armour `int|float|array` -> `int|array`, RammingAttack::getCollisionLocation p0 `int|float` -> `int`; 719 params
  narrower than HEAD in all), and newly typed params HEAD left untyped that the touch test then broke
  (Movement::getEntryDirection p0 `array` <- MovementOrder ...). Final safety pass over every changed signature: each
  param and return = HEAD's type UNION the new one, untyped on either side stays untyped (LSP-safe both ways: both trees
  were valid); `void`/`static`/`self`/`mixed` returns keep HEAD's; changed non-signature lines (property types) put back to
  HEAD. So nothing is narrower than HEAD and every widening is kept. Mathlib::getDistanceHex p1 back to untyped (HEAD).
- COST (to recover next batch): untyped params 1,630 -> 2,662 (94.1% -> 90.4%), missing returns 479 -> 633 (92.4% of those
  that can take one): HEAD types the strips removed and the loop did not write back, now untyped (safe: untyped never
  throws). Properties unchanged (488). Recovery idea: for each param / return typed at HEAD and untyped now, write HEAD's
  type with `null` added where `--check` wants it, family-wide, then `--check` / touch / suites (tooling, not by hand).
- Touch: the two accepted made-up arguments (legacyBerthFits, firingSpentAbility) now report `?BaseShip` / `?int` in
  their TypeError text: accepted.json entries updated (callers checked: the jump-in placement passes the opening ship,
  the turn is the game turn).
- Gates (lab): five suites green (run 17 ok, classes all match, firing all match, gamedata all match, touch all match),
  ai-driver 182 decisions 0 not ok, `php -l` clean on the 136 changed files, `--check` 0 with the new default (0 static),
  touchcheck 0 over 1,808 of 1,856, comments.php output unchanged from HEAD (AIView comment tokens identical to HEAD),
  wire no new groups (3 / 12), static ship generation (to /tmp) 92 files, no warnings.
- Not done (time box): the held-out uninstrumented smoke round (e.g. 300+48, at most 8 jobs, in the lab:
  `sh tools/strict-types/smoke.sh 300 48 8`), and the type recovery above.
- KNOWN_BUGS: nothing new.
- Time: about 45 minutes (hand widening 5, strip rounds 20, direct widening 3, safety union and gates 12, notes 5).

## Batch 36: batch 35's lost types written back by widening in place (lab instance)

- Ran in the LAB instance (`fvlab-php-1`), evidence /tmp/fvtypes35/types.json reused (no re-collect).
- New tool tools/strict-types/restore.php (AST, no strip). Restore mode: every param / return typed at 3dcee934e (the
  tree before batch 35, exported with `git archive` into the container) and untyped now gets its 3dcee934e type, LSP-safe
  over the own class / interface hierarchy, to a fixed point (see the README). Result: 1,032 params and 154 returns
  restored; 0 dropped by the hierarchy rules, 0 skipped (traits, duplicated class names, renamed params, intersection
  types): batch 35 had stripped whole families, so every family came back whole.
- `--check` (ST_MAYNULL on) then said 293 evidence + 370 static contradictions, all a kind the restored type lacked
  next to batch 35's nullable widenings (the null now reaching these: onDamagedSystem p0 / p1 / p4 in every weapon,
  getDefensiveDamageMod / getDefensiveHitChangeMod p1, absorbDamage p0 / p1, doProtect, getExtraPulses p0 ...).
  `--widen` mode, fed from the check lines: pass 1 378 widenings, pass 2 36 (one call level deeper), `--check` 0. All
  414 were `+null` (411 params, 3 returns: EdfNetLinks::pickCorridor `?array`, ShipSystem / EnergyDiffuser
  ::doesProtectFromDamage `int|float|null`). No type was narrowed and no type of HEAD was removed.
- Counts (scripts/untyped-count.php, faction data excluded): untyped params 2,653 -> 1,621 (90.3% typed, not mixed),
  missing returns 633 -> 479 (93.9% of those that can take one), properties 487 unchanged. The same counts as the
  3dcee934e tree; every type batch 35 lost is back (batch 33/34 reported params 1,630, returns 479, properties 488 with
  the earlier count).
- Touch: the two accepted made-up `$target` arrays of TrekShieldFtr / TrekShieldProjectionKelly::doProtect now read
  `?BaseShip` in the TypeError text: accepted.json updated (callers ShipSystem.php:1867 and particle.php pass the target
  ship, as before).
- Gates (lab): five suites green (run 17 ok, classes all match, firing all match, gamedata all match, touch all match),
  ai-driver 182 decisions 0 not ok, `php -l` clean on the 26 changed files, `--check` 0 (0 static), touchcheck 0 over
  1,808 of 1,856, comments.php output identical to HEAD's, wire no new groups (3 / 12), static ship generation (to
  /tmp) 92 files, no warnings.
- Held-out uninstrumented smoke round in the lab (`sh tools/strict-types/smoke.sh 300 48 8 /tmp/fvsmoke36`, ~5 min):
  48 games, 44 factions, avg turn 5.7 (43 active, 5 finished); 1 game (317, Dilgar vs EA) with typing errors, both
  types OLDER than this batch (3dcee934e had them narrower still):
  - Debug::error p0 was `Exception`, its docblock and body say Throwable|Exception: AIDriver::run's `catch (Throwable)`
    passed it a TypeError, so the real error was hidden. Widened to `Throwable`.
  - the hidden one: TacticalAI::submit p4 / Manager::submitShipsForPlayer p4 `?int $activeship`, but
    TacGamedata::$activeship is `int|array|null` (an array when ships move at once) and submitForPlayer already takes
    `int|array|null`. Both widened to `int|array|null`. The evidence (smoke games 0-47 and the suites) never passed an
    array there, so --check could not see it. Game 317 replayed after the fix: turn 7, 0 errors.
  Gates re-run after the three widenings: suites, ai-driver, --check 0, touchcheck 0, wire: all as above.
- KNOWN_BUGS: nothing new.
- Time: about 25 minutes (tool 5, restore + check / widen 3, gates 4, smoke and its fix 10, notes 3).

## Scenarios suite, batch 1: marines and boarding (lab instance, 2026-12-19)

A new snapshot suite, `tests/server/snapshot/scenarios.php` (README: "Scripted scenarios"): hand-built in-memory games
resolved by FireGamePhase::advance's own steps (prepareFiring, automateIntercept, fireWeapons, setCriticals), each with
seeds 1-6. 29 scenarios, 174 runs, 0.1 s, 7 KB of fixtures. Groups: marines (20: delivery in the three modes, capture,
wreak havoc, sabotage, rescue, edge cases: Narn defenders, no defenders left, target already captured, sabotage target
already destroyed with and without a pod), claw (4: GrapplingClaw capture / sabotage / rescue, destroyed claw's marine
exchange), limpet (5: doLimpetBore on the first, third and last turn, small system, not yet active).

- Typed tree and base tree (FV_SNAPSHOT_ROOT=tools/strict-types/base) give identical snapshots, 0 errors: no typing bug
  on these paths. No source/server change.
- Gameplay bugs recorded, not fixed (KNOWN_BUGS.md): checkShipCaptured counts the attackers just killed (a ship whose
  defenders and attackers all fall in one round is captured); doRescueMission on a captured ship never ends its
  critical and also runs for a party sent back to its pod in the same phase; doWreakHavocMission roll 1 caps its damage
  with the C&C's health.
- Coverage (PCOV, `sh tools/coverage/run.sh suites`, scenarios added to run.sh): suites 165,741 -> 166,167 lines
  (+426), union 177,814 -> 178,215; without model/ships suites 44.7% -> 45.3%. On the 26 targeted methods (the
  marines missions in ShipSystem, Marines, GrapplingClaw, howManyMarines; 791 executable lines, smoke games 0) the
  suites went from 230 to 623 lines: doLimpetBore 0 -> 43/43, checkShipCaptured 0 -> 46/46, doCaptureMission 0 -> 50/53,
  doWreakHavocMission 0 -> 43/60, doSabotageMission 0 -> 41/52, doRescueMission 0 -> 26/34, sabotageTargetLost 0 -> 16/16,
  returnMarines 0 -> 13/22, GrapplingClaw::onDamagedSystem 45 -> 71/98, exchangeMarines 0 -> 13/13.
- Left in these methods: wreak havoc's gravitic / OSAT and profile branches, the Narn / enhancement / officer roll
  mods, returnMarines' fallback to another attached pod (same player, same team), fighter-flight pods in
  incrementMarineAmmo, Marines / GrapplingClaw attach refusals (advanced armour, Mine / Terrain, section full, speed
  difference).
- Next batches, most valuable first: (1) jumps, gates and vortices (JumpEngine::criticalPhaseEffects,
  closeExpiredVortices, stampExitManifests: two-turn games with the jump order and the vortex notes loaded);
  (2) docked units (HangarOps: a flight docked a full turn, whileDocked reloads, a carrier destroyed with flights
  inside); (3) ramming edge cases (a ram at a destroyed or jumped target, flights ramming, the failed-attach auto-ram);
  (4) GravityNet / EWGraviticTractingRod (Pre-Firing order, the target's forced move resolved in Movement); (5)
  hook-only systems from COVERAGE.md "Fielded but never used" (each needs one scenario calling the phase that runs its
  hook). A two-turn helper (resolve, then reload crits / damage as getTacShips would, advance) would serve most of them.
- Time: about 40 minutes (reading 10, harness and scenarios 15, gates 5, coverage 5, notes 5).

## Scenarios suite, batch 2: jumps, gates, vortices, docked units (lab instance, 2026-12-19)

The scenarios suite now resolves a turn the whole way FireGamePhase::advance does (adds closeExpiredVortices,
stampExitManifests, generateIndividualNotes, and onIndividualNotesLoaded before onConstructed), runs Initial Orders'
jump sweeps on request, and has a two-turn helper (`scNextTurn`: the next turn rebuilt from the same units, every
damage, critical and note of the resolved turn put back by id as the next load would; README "Scripted scenarios").
Two groups added, 11 + 7 = 18 scenarios more: 47 scenarios, 300 runs, 0.2 s, 12 KB of fixtures.

- jump (12): boost-to-hyperspace jump of a legacy drive (Cylon Basestar) with the drive intact / damaged / destroyed;
  a ship's jump point with its 'Vortex' note loaded: opening turn, opening with a damaged drive (the d100 failure roll
  destroys the ship on some seeds), not maintained, maintained (closes: systems left online), the four-turn cap, out
  of range, holder destroyed, two turns; a gate's 'VortexHold' running out over three turns; gate claims (one, two
  players at 3 / 5 hexes, a 4 / 4 tie the dice decide).
- docked (6): a Gamma Starfury flight in an Omega's Hangar ('hangarUsage' note), missiles spent: reload after a full
  turn with a HANG_ORD pool, none the turn it docked, none without a pool or with full racks, the reload on the second
  of two turns, the carrier destroyed with the flight inside (escape roll, flight lost).
- Harness gap found and closed: the snapshot read `$sys->individualNotes ?? []`, and the property is protected, so
  batch 1's snapshots never had a note in them. Now `getIndividualNotes()`. With that and generateIndividualNotes in
  the resolution, batch 1's 174 runs differed only by added notes (hangarUsage, Attached, ClawAttached), checked line
  by line, and were re-recorded; typed and base tree identical after.
- Typed tree and base tree identical, 0 errors, no TypeError: no typing bug on these paths. No source/server change.
- Gameplay: nothing recorded in KNOWN_BUGS.md; every result read as the rules in the code's comments say.
- Gates: six suites green (run, classes, firing, gamedata, touch, scenarios on both trees), `php -l` clean, `--check`
  0 (0 static), touchcheck 0 over 1,808 of 1,856.
- Coverage (`sh tools/coverage/run.sh suites`): suites 166,167 -> 166,589 lines, without model/ships 45.3% -> 46.0%.
  On 25 targeted methods (633 executable lines) the suites went from 150 to 394: doHyperspaceJump 0 -> 49/65,
  resolveGateClaims 0 -> 41/45, rollVortexJumpFailure 3 -> 35/35, openVortexAtGate 0 -> 14/14, pickGateClaimWinner
  0 -> 20/20, getVortexClosureReason 12 -> 22/30, getGateVortexClosureReason 0 -> 6/6, getVortexPowerViolations
  0 -> 10/10, getMaintainDeclaration 5 -> 9/9, openSignalledGates 7 -> 11/11, FighterMissileRack::whileDocked
  0 -> 37/41, HangarOps::drawReload 0 -> 7/7, processCarrierDestructionEscapes 27 -> 30/32.
- Left: openExitVortex and stampExitManifests' manifest half (reinforcement exits: need the reinforcements slots),
  destroyGateOnReactorLoss (4/28: a gate with its reactor shot out), AmmoMagazine::whileDocked and Marines::whileDocked
  (0: a docked flight with a magazine / marines), SelfRepair::gatherDockedUnitRepairs (5/65: a ship docked in a
  docking bay, shipsDocked), Vorlon capacitor upkeep, Phasing Drive, flights jumping.
- Next, most valuable first: (1) ramming edge cases; (2) the docked leftovers above (docking bay + SelfRepair,
  magazine / marines reloads); (3) GravityNet / tractor; (4) reinforcement exits (openExitVortex); (5) hook-only
  systems from COVERAGE.md.
- Time: about 35 minutes (reading 10, harness 8, scenarios 10, gates and coverage 5, notes 3).

## Scenarios suite, batch 3: ramming, docked leftovers, Gravity Net (lab instance, 2026-12-19)

Harness: a scenario can ask for Pre-Firing first (`'preFiring'`: `scPreFiring`, Firing::preparePreFiring and
firePreFiringWeapons with the game at phase 5, as PreFiringGamePhase::advance), and for a `'loaded'` callable run after
onConstructed (state the load sets after the enhancements); `scPath` gives a ship this turn's moves through given hexes.
The snapshot adds AmmoMagazine rounds, skin-dance results and Gravity Net forced moves (keys only where present, so
batches 1-2 are unchanged). Two groups added and one extended, 14 + 4 + 6 = 24 scenarios more: 71 scenarios, 444
runs, 0.3 s, 22 KB of fixtures.

- ram (14): a declared ram (an order with its DB id, as declared ones load) at an intact Omega, at a destroyed one, at
  one that jumped out (HyperspaceJump damage); a Shuttle flight ramming; Pre-Firing auto-rams into an Enormous starbase
  (Circasian Taryn): an Omega (cannot skin-dance), Shuttles skin-dancing at speed 5 (success / aborted), 16 (failed:
  the ram), 0 (invalid: the ram); Firing::createFailedAttachRamOrders for a breaching pod and a Claweagle in the base's
  hex that never attached, and a pod whose marines attach (no ram); a MeteorSwarm entered by an Omega at speed 6
  without and with meteor defence declared on every intercepting gun, and at speed 2.
- docked (+6): Marines::whileDocked (a breaching pod's spent marines, MAR_CONT pool of 4 / none), AmmoMagazine::
  whileDocked (a High Templar's spent AMMO_FB rounds, HANG_ORD pool / none), a Scribe in a Traveler's Docking Bay
  ('bayShipsDocked' note) repaired by the Traveler's SelfRepair (gatherDockedUnitRepairs) after docking last turn and
  this turn.
- gravity (4): a Rogata's Gravity Net moving a Tethys, refused on a larger Omega, two nets on one target, a Priority
  net against a larger move.
- Typed tree and base tree identical, 0 errors, no TypeError: no typing bug on these paths. No source/server change.
- Gameplay, in KNOWN_BUGS.md: GravityNet::beforeDamage (gravitic.php:1120) picks the primary net while the Pre-Firing
  shots are still being rolled, so two nets that both hit move the target twice (gravnet-two-nets seed 1).
  Read as intended or harmless, not recorded: a declared ram at a destroyed or jumped-out ship still rolls to hit (no
  damage either way; the client does not offer it); a ship docked in a bay this turn is still on the Traveler's repair
  queue (gatherDockedUnitRepairs has no dock-turn test; runDockedShipsSelfRepair's own does, for the docked ship's
  own SelfRepair).
- Gates: six suites green (run, classes, firing, gamedata, touch, scenarios on both trees), `php -l` clean, `--check`
  0 contradicted (0 static), touchcheck 0 over 1,808 of 1,856.
- Coverage (`sh tools/coverage/run.sh suites`): suites 166,589 -> 167,185 lines, without model/ships 46.0% -> 46.9%
  (29,039 -> 29,610). On 29 targeted methods (819 executable lines) the suites went from 288 to 728:
  beforePreFiringOrderResolution 34 -> 98/118, getSkinDancingResult 0 -> 28/34, resolveMeteors 0 -> 26/26,
  defendAgainstMeteor 0 -> 38/43, getRamHitLocation 1 -> 12/16, createFailedAttachRamOrders 18 -> 40/41,
  firePreFiringWeapons 44 -> 65/71, SelfRepair::gatherDockedUnitRepairs 5 -> 61/65, runDockedShipsSelfRepair 4 -> 14/14,
  AmmoMagazine::whileDocked 0 -> 40/40, Marines::whileDocked 0 -> 35/38, drawMarineReload 0 -> 7/7,
  GravityNet::beforeDamage 2 -> 15/16, doGravityNetMove 0 -> 14/14, GravityNetHandler (4 methods) 0 -> 30/30.
- Left: the forced move's later use in Movement (the "prefire" order as the next phases read it), graviton tractor
  (no such server class found: TractorBeam / SWTractorBeam are other systems), RammingAttack's Dust Zone and drift
  overrun paths, reinforcement exits (openExitVortex), destroyGateOnReactorLoss, flights jumping.
- Next, most valuable first: (1) reinforcement exits and the gate reactor loss; (2) Dust Zone / drifting terrain
  overruns (createDustZoneOrders, getDriftOverruns); (3) hook-only systems from COVERAGE.md.
- Time: about 30 minutes by the clock (reading 8, harness and scenarios 12, gates and coverage 6, notes 4).

## Scenarios suite, batch 4: reinforcement exits, drifting terrain, hook-only systems (lab instance, 2026-12-19)

Harness: the null connection now answers `select LAST_INSERT_ID()` with the last INSERT's id (1000000 up). Before, a
unit spawned mid-resolution (Manager::insertSingleShip: a jump point) got id 0 and was stored at `$gamedata->ships[0]`,
over the first ship in the list, so batch 2's three gate-claim scenarios (jump.json.gz) had lost a ship from their
snapshots; re-recorded, checked by diff: only the vortex's id (0 -> 1000000) and the ship that was missing (unit3, an
Omega with its hangarUsage note) changed. The snapshot adds a reinforcement's `arrival` ([arrivalTurn, arrivalVia]) and
an exit order's `hex`, only where present. Three groups added, 8 + 8 + 21 = 37 scenarios more: 108 scenarios, 666
runs, 0.5 s, 69 KB of fixtures.

- exit (8, allowReinforcements): an Omega in hyperspace declaring an exit in Initial Orders (spawnExitVortices /
  openExitVortex: the deviation roll, the SpawnJumpPointExit, the scatter note, the declaration moved and written), its
  rider stamped with next turn's arrival and a berth on an opener that declared nothing refunded (stampExitManifests /
  stampArrivingReinforcements); the same with nothing declared; a ShadowDestroyer's PhasingDrive (SpawnJumpPointPhaseIn,
  "phases in"); a gate holding an exit for a rider (collectGateExits), held and on its last turn (refund); a gate whose
  Reactor is destroyed this turn, earlier, and while holding a jump point.
- terrain (8): an asteroid (asteroidSNew) and a meteor swarm drifting onto an Omega that then moves away
  (getDriftOverruns and the overrun branch of beforePreFiringOrderResolution), an Omega standing still under the drift
  (no order), a Shuttle flight overrun; the Dust Zone on an Omega and a Shuttle flight (speed 14) at full coverage, a 50%
  clump crossed and missed.
- hooks (21): one ship per hook-only class, shot at by an Omega (every weapon bearing, called at the system) and a
  Gamma Starfury flight in its hex: AbsorbtionShield and GraviticThruster (Drakh), InvulnerableThruster
  (DrakhMobileDefensePlatform), ConnectionStrut (GromeTelgarAM), FighterRail (StrikeCarrier), FlagBridge (Nitratha),
  GraviticShield (Lyata), MagGraviticThruster (ShipBattlehex), MindriderThruster / ThoughtShieldGenerator /
  SecondaryCnC (Consortium, CnC destroyed), SWRayShield, ShadowPilot (damaged), SubReactorUniversal (CircasianTaryn,
  damaged and destroyed), ThirdspaceShieldGenerator, TrekShieldProjector, EMShield (Pelta),
  CoopStructureSelfRepair (Triad shot at, and repairing its friends: an Omega, a damaged fighter, a Hyperion with its
  primary structure gone, one out of range), HkControlNode (damaged).
- Typed tree and base tree identical, 0 errors, no TypeError: no typing bug on these paths. No source/server change.
- Gameplay, in KNOWN_BUGS.md: JumpEngine::destroyGateOnReactorLoss (baseSystems.php:7496) never passes its "already
  gone" guard: the gate's Reactor runs first in Criticals' pass 2 and Reactor::destroyShipOnDestruction has already
  immolated it, so the gate never dies through the intended 'JumpFailure' entry (exit gate-reactor-lost*). Read as
  intended, not recorded: a gate's programmed hold of H turns opened on turn T closes at the end of turn T+H (open
  T..T+H), so a rider on its last-but-one turn is still stamped.
- Gates: six suites green (run, classes, firing, gamedata, touch, scenarios on both trees), `php -l` clean, `--check`
  0 contradicted (0 static), touchcheck 0 over 1,808 of 1,856.
- Coverage (`sh tools/coverage/run.sh suites`): suites 167,185 -> 167,767 lines, without model/ships 46.9% -> 47.8%
  (29,610 -> 30,192); suite scenarios 7,594 -> 11,513. On the targeted methods (the exit / manifest / drift methods and
  every own method of the 19 hook classes, 952 executable lines) the suites went from 548 to 815: openExitVortex
  0 -> 34/37, stampArrivingReinforcements 0 -> 17/17, stampExitManifests 10 -> 14/14, collectGateExits 5 -> 9/9,
  getExitDeclaration 2 -> 9/9, writeVortexScatterNote 0 -> 11/11, rollExitDeviation 0 -> 4/4, findLegalExitHex
  0 -> 5/6, getDriftOverruns 3 -> 21/21, SubReactorUniversal::criticalPhaseEffects 3 -> 25/38, CoopStructureSelfRepair
  (6 methods) 15 -> 92/98, ConnectionStrut::testCritical 17 -> 25/28, MagGraviticThruster::addCritical 0 -> 8/14, the
  Absorbtion / SWRay / Trek shields' defensive mods 0 -> 17/17. destroyGateOnReactorLoss 4 -> 6/28 (the dead branch
  above). chooseDustZoneSide 20 -> 30/31 (the flight's armour side); createDustZoneOrders /
  getDustZoneBearings were already covered by another suite.
- Left (not reachable from a resolution, or not cheap): EMShield's stormDefenceRank / isStormDefenceActive
  (stripForJson and the POST path only, no resolution hook), checkIsFighterUnderShield on the three shields (no fighter
  shot reached it), InvulnerableThruster::testCritical (the platform took no hit in 6 seeds), ShadowPilot 13/22,
  SecondaryCnC 5/13, HkControlNode::getUncontrolledMod 14/19, FighterRail::onIndividualNotesLoaded 3/8, flights
  jumping, the exit's two-turn life (scNextTurn does not carry spawned units or the reinforcement columns).
- Next, most valuable first: the scenario work has reached the rules the COVERAGE.md lists name; what is left there is
  smoke-side (the "never used" table is judged by smoke games and stays at 69 by design; 60 of its 69 rows now show
  their methods reached by the suites) and four big never-hit methods no suite reaches (BaseShip::getHitSystemByDice,
  stripForJsonDisguised, MindriderHangar::dropoutFighters, HypergravitonBlaster::resolveRakingWithTransfer). Candidates:
  (1) a disguise / hidden-unit gamedata case (stripForJsonDisguised), (2) Mindrider hangar dropout and the Hypergraviton
  raking transfer as two more hooks, (3) scNextTurn carrying spawned units and the reinforcement columns, for the
  exit's arrival turn and closure. Beyond that, returns diminish: HangarOps (27% suites) and Officers are the big files
  left, and both want their own harness rather than more scenarios.
- Time: 15:44 to about 15:56 by the container's clock (reading 3, exit 4, terrain 2, hooks 3, gates and coverage 2,
  notes 2), well inside the 45-minute box.

## Batch 37: the scenarios suite as type evidence, the touch-veto params (lab instance)

- Ran in the LAB instance (`fvlab-php-1`). No strip anywhere: only add-only apply runs, passthrough, and widening in place.
- Tooling: collect.sh runs tests/server/snapshot/scenarios.php next to the four suites; merge.php takes an optional 4th
  argument (collect.sh: `FV_COLLECT_BASE=<types.json>`) that folds an earlier types.json in, so batch 35's smoke-game
  evidence (games 0-47, /tmp/fvtypes35) was reused, not replayed (source lines unchanged since: write sites stay valid).
  Collect: suites + scenarios + ai-driver in 4.5 min into /tmp/fvtypes37/types.json (kept in the lab for the next batch):
  10,129 -> 10,200 functions with evidence (71 new, all from the scenarios), 236 more with a new parameter kind.
- Apply (add-only) to 0 + passthrough (6): 156 params, 40 returns, 6 properties. 52 of the 116 changed method names are
  among the 71 methods only the scenarios reach; the rest are new kinds in methods already seen and their callees. Since
  the other evidence was already applied to 0 at HEAD, essentially all of it is the scenarios' contribution.
- `--check` afterwards: 1 contradiction from the new evidence on an OLD type: EWentry::__construct p4 `int`, the
  AIBenchmark caller passes `min(2, $points)` (int|float): widened in place (restore.php --widen) to `int|float`. Two on
  new types: getNearestGateSignaller p2 `int` -> `?int` (firing.php:769 passes `$gamedata->forPlayer`);
  ShipSystem::returnMarines p2 (`$critical->param`, an untyped property of any kind, and the body guards with is_array):
  left untyped, on ST_SKIP. Then `--check` 0. restore.php against HEAD: 0 types lost.
- Touch: 12 made-up arguments rejected by the new types, each caller checked (getEntryDirection, initMarineMission,
  doCaptureMission, repairBlocks, findLegalExitHex, the three Gravity Net methods, getSkinDancingResult; touchcheck:
  getJumpFailureChance, orbitalStructureResult, anticipationShift): accepted with the callers as the reason.
- The touch-veto params (hand-candidates "Next"): apply.php `ST_NO_TOUCH_VETO=1` types the params the veto kept untyped
  (the inference needs EVERY call site in source/server certain, so the touch argument is made up by construction).
  32 params + 4 follow-ons (+2 properties) typed; 18 touch regressions and 8 touchcheck coercions (bool/string params
  given an int in a coercive file) accepted in accepted.json with "made-up <kind>, every call site passes <kinds>".
  Officers::firingSpentAbility's existing entry updated (now fails at p3 `int` first).
- Counts (scripts/untyped-count.php --all): untyped params 1,630 -> 1,438 (94.8% typed, not mixed), missing returns
  479 -> 439 (94.7% of the 8,590 that can take one), untyped properties 488 -> 480. Strict files unchanged (2,863).
- Gates (lab): six suites green (run 17 ok, classes / firing / gamedata / touch / scenarios all match; scenarios also on
  the base tree), ai-driver 182 decisions 0 not ok, `php -l` clean on the changed files, `--check` 0 (0 static),
  touchcheck 0 over 1,771 of 1,856, comments.php output unchanged, wire no new groups (3 / 12), static ship generation
  92 files, no warnings.
- Held-out uninstrumented smoke: after the evidence types `smoke.sh 500 48 8` (48 games, 64 factions, avg turn 5.8),
  after the veto params `smoke.sh 548 24 8` (24 games, 48 factions, avg turn 6.0): 0 typing errors. Game 543's 20
  "errors" are FV_DEBUG log lines (EM orders rejected in a nebula), not errors.
- KNOWN_BUGS: nothing new.
- Time: 16:22 to about 16:52 (reading 2, collect 5, apply / check 5, gates and smoke 8, veto params 6, notes 4).


## Batch 38: the return buckets, typed overrides joining retPlan, hand constructors (lab instance)

- Ran in the LAB instance (`fvlab-php-1`). No strip: add-only apply runs, hand types, one widening in place.
- Measurement (apply.php `ST_RET_WHY=<file>`, new): of the 439 untyped returns, 427 are method declarations the class
  walk sees (the rest: traits / functions). Why retPlan left them:
  - never ran and a `return` not statically certain: 211 (by shape: local / param 112, function call 19, ternary 17,
    array read 15, `$x->m()` 12, `$this->p` 10, static call 7, `$x->p` 7, other 12);
  - body may end without a value (bare `return;` or a reachable end next to value returns): 122;
  - an override below blocks it: 55, of which 45 because the override was ALREADY TYPED (retPlan only planned untyped
    overrides; an add-only run never revisits a parent once its children got types in an earlier run);
  - ran, but the kinds have no type (more than 3 members or an `other` kind): 33; abstract 3; ST_SKIP 3.
- Tool for the typable bucket: in retPlan an override already typed now joins by its declared type (`ST_NO_TYPED_BELOW=1`
  off); the parent takes its own evidence plus that type, so it is never narrower than a child. One apply run wrote 31
  returns (14 value, 17 void: ShipSystem / Weapon hooks such as fire, setAmmo, criticalPhaseEffects; BaseShip::isDisabled,
  getLocations; Weapon::getAvgDamage, getNormalLoad, getOverkillSystem ...); the next run wrote 0. `--check` then found 1
  static contradiction: AmmoMissileRackS::firedOnTurn `bool` returns `parent::firedOnTurn()`, now Weapon's
  `int|float|bool` (Weapon's body returns only bools; the int|float comes from AoE / torpedo / Trek overrides). Widened
  in place (restore.php --widen) to `int|float|bool`; `--check` 0. restore.php against HEAD: 0 types lost.
- Constructors (hand, from the `new` sites and what the param feeds):
  - LacannaReeva (OSAT -> MediumShip) and ValkyrieFtr (FighterFlight), the only coercive-file constructors ctor-why
    still lists (8 params, not 27: the rest were done earlier): the parent's exact signature. The params are passed
    unchanged as the first statement, so a coercive file coerces the same value the same way, only one call earlier.
  - PlayerSlot `$surrendered` `int|float|null` (stored into the `int|float|null` property in a strict file; DB
    bind_result int or null; the AI / effects-test sites pass null).
  - MovementOrder `$heading` / `$facing` `int|float|null`, Ballistic `$facing` `?int` (kept on ST_SKIP, now as hand
    types): ST_WHY lists every certain call site; their kinds are int, int|float (baseSystems.php:9953,
    specialWeapons.php:11683) and int|null; evidence is int only; the body casts with (int) as before.
  - OutputReducedOneTurn / ChargeHalve / DamageSystem `$turnend` `int|float|null = 0`, like every other Critical
    constructor: the by-name factories (DBManager.php:3604 / 3755, PreBattleDamage) pass the DB's int or 0.
    OutputReducedOneTurn's `if ($turnend == 0)` guard used to turn false / "0" into turn+1 too; no caller passes one.
  - Left: the "not passed plainly" ones (MultiBombRack, MultiDefenseLauncher, Enveloper, AdvParticleBlastGun) and
    CombatTransporter `$elite` (parent untyped).
- Counts (scripts/untyped-count.php --all): untyped params 1,438 -> 1,423 (94.9% typed, not mixed), missing returns
  439 -> 408 (95.0% of the 8,590 that can take one), untyped properties 480 (unchanged). Strict files unchanged (2,863).
- Gates (lab): six suites green (run 17 ok; classes / firing / gamedata / touch / scenarios all match; scenarios also on
  the base tree), ai-driver 182 decisions 0 not ok, `php -l` clean on the 9 changed files, `--check` 0 (0 static),
  touchcheck 0 over 1,771 of 1,856, comments.php output unchanged (no comment line touched), wire no new groups
  (3 / 12), static ship generation (to /tmp) 92 files, no warnings, restore.php against HEAD 0 lost.
- Held-out uninstrumented smoke `smoke.sh 572 24 8` (24 games, 48 factions, avg turn 5.9, max 7): 0 typing errors.
- More smoke evidence (step 3): `FV_COLLECT_SMOKE=24 FV_COLLECT_SMOKE_FIRST=48 FV_COLLECT_BASE=/tmp/fvtypes37/types.json`
  ran the suites, scenarios and ai-driver, then died in the smoke games after ~13 min with exit 137 and the container
  restarted (restart count 1; the new cgroup shows no oom_kill, so the VM most likely ran out of memory with 4
  instrumented games). No types.json was written; not retried (time box). Next time: `FV_COLLECT_SMOKE_JOBS=2`.
- Typing bugs: none found by the gates or the smoke. The one contradiction (AmmoMissileRackS::firedOnTurn) was the
  static rule reading the newly typed parent, not a runtime failure.
- KNOWN_BUGS: nothing new.
- Time: 16:50 to about 17:25 (reading 3, measurement + tool 6, apply / check 2, constructors 6, gates and smoke 6,
  smoke collect 18 (failed), notes 4).

## Batch 39: explicit null returns, the trailing-comment Nop, for-init locals, smoke evidence at 2 jobs (lab instance)

- Ran in the LAB instance (`fvlab-php-1`; it had restarted at 17:19, three minutes before the batch, and was up). No strip:
  add-only apply runs.
- The "body may end without a value" bucket (step 1). New tool `explicit-null.php` (AST, `--dry`, `--list`,
  `ST_NO_EXPLICIT_NULL=1` off): in a named function / method with a value return, no declared return type, not by-ref,
  not a generator, not a constructor, every own bare `return;` becomes `return null;` and a reachable end gets
  `return null; ` before the closing brace ON THE SAME LINE (evidence is keyed by file:line, so lines must not move).
  PHP already returned null in both cases: behaviour is unchanged.
  - Bug found on the first run: apply.php's `terminates()` (and the tool's copy) read the last statement, but php-parser
    turns a comment after the last statement (`return parent::dynamicScale(..); //multiplier ...` then `}`) into a
    trailing `Stmt\Nop`. 55 of the 130 "may end" bodies were really ending in a return; the tool added a dead
    `return null;` and the type became `int|float|null` (SWIon::dynamicScale, then Weapon::dynamicScale, then a static
    contradiction on every `$animationExplosionScale`). Reverted, both `terminates()` now drop trailing Nops, re-run.
  - Result: 75 functions edited, 5 bare `return;` rewritten, 72 explicit ends added (2 had both). Apply runs to a fixed
    point: 104 returns (102 + 2; 34 of them from the code alone, the rest from evidence plus the explicit null; mostly
    `?bool`, `?int`, `?array`, `int|float|null`, `?string`, `string|bool|null` for Manager's error-or-value helpers),
    then 7 params inferred from the newly certain calls. No result would have been `mixed` (typeFor gives up past 3
    members: 36 returns stay "kinds not expressible").
- Smoke evidence (step 2): `FV_WORK=/tmp/fvwork39 FV_COLLECT_SMOKE=12 FV_COLLECT_SMOKE_FIRST=48 FV_COLLECT_SMOKE_JOBS=2
  FV_COLLECT_BASE=/tmp/fvtypes37/types.json` into /tmp/fvtypes39 (collect.sh already had the jobs switch). 12 games,
  not 24, for the time box; it ran next to step 1 (php-fpm container peaked ~1.5 GB, no OOM) and took 20 min (the
  suites ~4, the games ~16: one game took ~6 min alone). 12 games, 24 factions, avg turn 6.0, max 7, none died. Only
  4 more methods observed (10,200 -> 10,204): smoke games 0-47 had already reached most of what games reach. Add-only
  apply: 4 params, 2 properties.
- Step 3 (local inference): certainLocal now also takes a top-level `for` whose init assigns the local first (the init
  always runs before the condition; `ST_NO_FOR_INIT=1` off): loop counters returned or copied into a best-so-far local
  (AutomatedMovement::bestRawDir / bestProgressingDir / bestLateralDir / maneuverSpeedCap, Enhancements::
  lowCrewTrainingRoll, SingularityCore::getHexDirection): 6 returns and 3 params.
- Counts (scripts/untyped-count.php --all): untyped params 1,423 -> 1,409, missing returns 408 -> 298 (96.3% of the 8,590
  that can take one), untyped properties 480 -> 478. Strict files unchanged (2,863).
- Gates (lab): six suites green (run 17 ok; classes / firing / gamedata / touch / scenarios all match; scenarios also on
  the base tree), ai-driver 182 decisions 0 not ok, `php -l` clean on every changed file, `--check` 0 (0 static) against
  both fvtypes37 and fvtypes39, touchcheck 0 over 1,771 of 1,856, comments.php output unchanged, wire no new groups
  (3 / 12), static ship generation (to /tmp) 92 files no warnings, restore.php against HEAD 0 lost (after each commit).
  touch.php's "another error than recorded" went 126 -> 128 with the step-2/3 types: targets that already threw with the
  made-up arguments and now throw a TypeError instead (not a typing regression; touchcheck 0).
- Held-out uninstrumented smoke `smoke.sh 596 24 6` (24 games, 48 factions, avg turn 6.0, max 7, 1 finished): 0 errors,
  0 typing errors.
- Typing bugs: none in the game code; the tool bug above (trailing Nop) was caught by `--check` before any commit.
- KNOWN_BUGS: nothing new.
- Time: 17:22 to about 17:55, 33 min (reading 3, explicit-null tool + the Nop bug 6, apply / check / gates 6, for-init 4,
  waiting on the 12-game collect (ran in parallel from 17:23 to 17:43) 6, smoke 4, notes 4).

## Batch 40: definite assignment in arms and loops, evidence-free properties, the param buckets (lab instance)

- Ran in the LAB instance (`fvlab-php-1`; it had been restarted ~9 min before the batch and was up). No strip: add-only
  apply runs and two widenings in place. Evidence: /tmp/fvtypes39/types.json (unchanged).
- Measurement first (`ST_LOCAL_WHY`, new): of the 120 "never ran, local / param" returns, the locals certainLocal gave up
  on were: first mention a `foreach` 80 (mostly foreach value variables and best-so-far locals: uncertain by design),
  a write of uncertain kind 55, an `if` 25, a `try` 15, a `for` 5, other 9.
- Step 1, local inference (assign.php, each with an off switch): the defining statement may be an if/elseif/else, a
  switch with a default or a try whose catches define or leave (`ST_NO_ARMS`), and a local that lives in one top-level
  loop (defined in the body before any other mention, never mentioned in the header or after the loop;
  `ST_NO_LOOP_LOCAL`). The loop rule did most of it: loop-body locals passed as arguments made call sites certain.
  Apply runs to 0: 6 + 1 returns, 37 + 23 + 11 + 1 params (HangarOps 29 of them: it never runs in the suites, and its
  launch / dock helpers are called from loops over hangars and flights), Manager / DBManager helpers, PowerDecider,
  Officers, Enhancements.
  - `--check` then: 2 static contradictions on OLD types the new `?BaseShip` / `?ShipSystem` params feed (the inference
    is flow-insensitive: `$engine` is null-checked before the call, `$flight->phpclass` reads a nullable receiver):
    PowerDecider::forcedOff p0 `ShipSystem` -> `?ShipSystem` (crits() already takes null) and HangarOps::flightNameFor
    p0 `string` -> `?string`, then its return `string` -> `?string`; widened in place (restore.php --widen). `--check` 0.
- Step 2, properties. The `$this->p` / `$x->p` returns read properties of classes no run instantiated (LadderRule,
  TerrainLayoutRule, the Chameleon fields, HangarOps), which apply.php never typed (it needs evidence). New: such a
  family takes the union of the certain kinds of every write site plus the defaults (assign.php propStaticKinds,
  `ST_NO_PROP_INFER`).
  - Typing bug caught by the gates: the first version summed the static rule's kinds, which are fed by evidence
    (sampled array elements): `Weapon::$dp` became `int` from `$this->dp = $this->dpArray[$i]`, and the gamedata suite
    and ai-driver threw "Cannot assign float to property Weapon::$dp of type int" (Ipsha dpArray holds 0.5 etc.).
    Reverted the 23 property types; propStaticKinds now reads only certainKinds (stored per write site next to the
    static kinds; compound ops: `.=` string, ++/-- int, `+=`/`-=`/`*=` of a certain int / float). Re-run: 22 properties
    (ChatMessage x6 (its grouped declaration split: ChatMessage.php lines moved +5), FleetTestRule::$enabled,
    LadderRule::$isEnabled, TerrainLayoutRule::$name / $units, FighterFlight::$autoid, BaseShip::$structureAtCount /
    $expectedDamage, ShipSystem::$parentFighter, the five hex handlers' $name, Weapon::$rp / $deployedArcStart /
    $deployedArcEnd), then 2 returns behind them (LadderRule::ladder, TerrainLayoutRule::getName).
  - The evidence-backed untyped properties (blocker report): 125 families / 219 declarations, led by "no type for the
    kinds" (31 / 62), unknown receivers with locals of unknown kind (Manager.php:1124 / ElintModules.php:273 block
    `$amount` across EWentry / PowerManagementEntry / ShipSystem) and "no evidence for a redeclaration" (29 / 30). Not
    done in the time box.
- Step 3, the param buckets (apply.php `ST_PARAM_WHY`, new; 1,342 of the 1,360 untyped params are method params the
  class walk sees): never ran with an uncertain call-site argument 856 (a local 450, an untyped param 243, `$x->p` 71,
  an array read 65, `$x->m()` 10, other 17); called outside source/server 180; named in a string literal 138; by
  reference 53; ran but kinds not expressible 41; no call site 30; ST_SKIP 14; unresolved call site 9; touch veto 6;
  constructor / magic 6; other 9. Every param that RAN is typed except 41 (more than 3 kinds) and the by-ref ones.
- Counts (scripts/untyped-count.php --all): untyped params 1,409 -> 1,360 (95.1% typed, not mixed), missing returns
  298 -> 290 (96.4% of the 8,590 that can take one), untyped properties 478 -> 456. Strict files unchanged (2,863).
- Gates (lab): six suites green (run 17 ok; classes / firing / gamedata / touch / scenarios all match; scenarios also on
  the base tree), ai-driver 182 decisions 0 not ok, `php -l` clean on the changed files, `--check` 0 (0 static),
  touchcheck 0 over 1,771 of 1,856, comments.php output unchanged (no comment line touched), wire no new groups
  (3 / 12), static ship generation 92 files, restore.php against HEAD 0 lost.
- Held-out uninstrumented smoke `smoke.sh 620 24 6` (24 games, 28 factions, avg turn 5.6, max 7, 3 finished): 0 typing
  errors. Game 638 (Mindriders vs Nexus Makar) stalled on turn 2 on the KNOWN NexusLightChargeCannon undefined `$armor`
  (customNexus.php:7592, the same code in tools/strict-types/base; KNOWN_BUGS.md), not a typing error.
- Typing bugs: none in the game code. One tool bug, caught by the gamedata suite and ai-driver before any commit: the
  first evidence-free property rule read evidence-fed kinds (Weapon::$dp, above).
- KNOWN_BUGS: nothing new.
- Time: 17:52 to about 18:22, 30 min (reading 3, local measurement + arms / loop rules 6, apply / check / widening 3,
  property rule + the $dp bug 8, param buckets 3, gates and smoke 5, notes 2).

## Batch 41: entry points by hand, outside calls by class, live check, the instanceof guard (opt-in) (lab instance)

- Ran in the LAB instance (`fvlab-php-1`; restart count 5, last restart 16:16, none during the batch). No strip: hand
  types, add-only apply runs, widenings in place. Evidence: /tmp/fvtypes39/types.json (unchanged).
- Step 1, entry points (hand, from the callers in source/public; the client sends JSON numbers, the session holds the
  DB's int id, the pages cast `$_GET` / `$_POST` ids with (int)): Manager saveOrders / clearSavedOrders / sweepMines /
  rotateGraviticDrive (`int` gameid / userid / shipid, `?int` turn / phase / known from `$input[..] ?? null`, `?string`
  orders / moves: the JSON-string payloads), getSavedOrdersJSON / getMineSweepJSON / getMoveLocksJSON (game.php: the
  decoded gamedata's ints), deleteSavedFleet / changeAvailabilityFleet / getAutoDeployPlan / composeRandomFleet,
  getReplayGameData (`?int` user: replay.php allows no login), leaveLobbySlot, isGameLocked, getGameAccess,
  getGameLobbyDataJSON (`int` gameid: a null already died at `$lobbymodel->stripForJson()`), getTacGames,
  getRecentGames, getFirePhaseGames, canCreateGame, checkGamePassword (`string` gameid: `$_GET` raw; the body casts),
  registerPlayer / changePassword / authenticatePlayer (`string`, `$_POST`), submitSavedFleet (`int|string` isPublic:
  `$_POST` or 0), submitFleetForCpuSlot; ChatManager submitChatMessage / getChatMessages / get/setLastTimeChatChecked.
  The bodies' is_numeric checks stay (now dead for the typed ids; behaviour for numeric input unchanged: the pages
  are coercive, so a numeric string still arrives as an int; a non-numeric one is now a TypeError at the boundary).
- Tool (assign.php inferParam, `ST_NO_EXT_CLASS=1` off): "called outside source/server" was by method NAME, so
  `Manager::saveOrders(` in a page blocked DBManager::saveOrders too. A `Name::m(` call with a literal class now blocks
  only m of Name's own lineage (Name, its ancestors and descendants); `->m(`, `self::` / `static::` / `$x::` and strings
  still block every m. Apply runs: 15 + 28 + 3 params (DBManager's chat / password / saved fleet / saveOrders /
  getRecentGames / getGameAccess helpers, AISeats::releaseAbandoned, Manager::getGameLobbyData ...). "called outside"
  180 -> 48.
- `--check` after the hand types: 1 static contradiction, Manager::addCpuSlots p1 `int` fed by getGameLobbyDataJSON's
  first-draft `?int` gameid; the hand type became `int` (see above). `--check` 0.
- Step 2, the instanceof-guard rule (assign.php guardMap / guardKind, OPT-IN `ST_GUARD=1`): a variable read inside
  `if ($x instanceof T [&& ..]) {..}` or after `if (!$x instanceof T [|| ..]) {..; continue|break|return|throw;}` in the
  rest of that list is certainly a T, when the region cannot write $x (assignments, ++/--, foreach / list / catch
  targets, unset / global / static, by-ref args of own or built-in functions, unknown callees, `use (&$x)`); a function
  with `$$` / extract / compact / get_defined_vars / parse_str gets none. On, the apply runs wrote 31 params + 6 returns
  (HangarOps / Officers / VortexDisruptor / JumpEngine helpers, aoeDamage, torpedo getPhasingShield `?ShipSystem` ...),
  but `--check` then listed 26 contradictions on OLDER types the newly certain receivers reach: every
  getDefensiveDamageMod p0 `BaseShip` (torpedo.php:460 passes applyPhasing's `?BaseShip` $target through the new
  `?ShipSystem` receiver), getDefensiveHitChangeMod returns seeing string / null, EDF radius returns int vs float,
  DBManager::submitAmmo p3 seeing string, Nebula::offensiveBonus / adjustOffensiveBonus null, PlanetCrackerBeam
  prepareFiringOrder p2 null. Mostly flow-insensitive nulls; widening ~20 hand families to nullable in the time box was
  not worth it, so the applied types were reverted and the rule left off by default. Next: judge those 26 (ST_WHY) first.
- Step 3, `$amount` SITE_HINTS (Manager::submitSavedFleet amount#1 keep, ElintModules::writeResult amount#1 `int`:
  $effective sums maxFlow's int cells): they typed EWentry / PowerManagementEntry `$amount` `int|float|null` (the
  family's evidence already has a float), and `--check` then found 8 contradictions on `int` returns summing it
  (getDEW, getOEW, getEWbyType, getBlanketDEW, getAllEWExceptDEW, the two getBoostLevel). Reverted, hints removed.
  ShipSystem::$amount (Ammo) is still blocked by ammo.php:70 (a local of unknown kind).
- LIVE CHECK (new, lab site, curl + cookie jars): login, games / allgames / recent / fire-phase lists, chat post / poll /
  batched poll / playerChatInfo, creategame page, create a game (creategame.php POST), take / leave / retake slot 2 as
  player2, lobby page, randomFleet, buy one Hyperion each through gamedata.php POST (game went ACTIVE), gamedata poll,
  game.php, replay, saveOrders save / clear, mineSweep, gravRotate, autoDeploy, saveFleet. The deployment submit got
  the game-rule "Entry not found" (no deploy move sent), not a TypeError.
  - TYPING BUGS FOUND (from earlier batches; the suites and smoke call Manager directly with arrays, the pages do not):
    game.php / gamelobby.php / the gamedata.php poll were 500s on this branch:
    `Manager::getTacGamedataJSON()` `int $turn` got game.php's null and `array $activeship` got game.php's -1 /
    gamedata.php's `$_GET` string; `Manager::getTacGamedata` `int $turn` (its body tests `$turn === null`) and
    `int|array $activeship`; `DBManager::isNewGamedata` `array $activeship` got the lobby's int -1. Widened in place
    (restore.php --widen): turn `?int`, activeship `array|int|string` down the chain (isNewGamedata compares
    `json_decode($db) !== $activeship` as before: a string still always reloads, as in the base tree). And the catch
    blocks' `Debug::clientMessage(Exception)` got the TypeError (`catch (\Throwable)`): clientMessage / isInternalError /
    isDatabaseError take `Throwable` (isInternalError tests `instanceof Error`). After: 0 TypeErrors in the log.
- Counts (scripts/untyped-count.php --all): untyped params 1,360 -> 1,228 (95.6% typed, not mixed), missing returns 290
  (unchanged), untyped properties 456 (unchanged). Strict files unchanged (2,863).
- Gates (lab): six suites green (run 17 ok; classes / firing / gamedata / touch / scenarios all match; scenarios also on
  the base tree), ai-driver 182 decisions 0 not ok, `php -l` clean on the changed files, `--check` 0 (0 static),
  touchcheck 0 over 1,771 of 1,856 (touch.php's "another error than recorded" 128 -> 132: made-up touch arguments to the
  entry points now TypeErrors), comments.php output unchanged, wire no new groups (3 / 12), static ship generation 92
  files no warnings, restore.php against HEAD 0 lost.
- Held-out uninstrumented smoke `smoke.sh 644 24 6` (24 games, 28 factions, avg turn 5.8, max 7, 2 finished): 0 errors,
  0 typing errors (it ran while the live-check widenings landed; they only loosen types).
- KNOWN_BUGS: nothing new.
- Time: 18:22 to about 18:55, 33 min (reading 3, entry points 6, outside-call rule 3, guard rule + its check 7,
  gates 4, live check + the getTacGamedataJSON fix 6, $amount hints 3, notes 2).

## Endpoint suite (lab instance, 2026-12-19)

- Why: batch 41's live check found game.php, gamelobby.php and the gamedata.php poll returning 500 on this branch for
  several batches (null `$turn`, activeship -1 / a `$_GET` string, Debug methods typed Exception); the snapshot suites
  call Manager directly with arrays and never pass what the pages pass. Now a REQUIRED gate for every typing batch.
- `sh tests/server/endpoints/run.sh` (host; runs tests/server/endpoints/endpoints.php in fvlab-php-1 against
  http://nginx, curl with a cookie jar per player), ~15 s, 80 requests: player1 / player2 log in; games.php, allgames,
  recent, fire-phase lists, creategame page, getFactions; game A (two humans): creategame.php POST, the lobby poll,
  slot.php take / leave / retake (form and JSON body), game.php / gamelobby.php in a LOBBY game with and without
  turn / activeship, polls with activeship "-1" and an empty turn, the APCu fast poll, randomFleet, gamelobbyloader,
  gamelobby leave by GET; chatdata post / poll / batched poll, playerChatInfo POST / GET; saveFleet (isPublic a JSON
  bool, as the TS sends), getSavedFleets, loadSavedFleet, changeAvailabilityFleet, deleteSavedFleet; game B (player1
  against a CPU slot): the buy (Ready, gamedata.php POST as submitGamedata sends it), the CPU fleet's autoCompose, then
  TWO whole turns through gamedata.php (turn 1 Deployment, Initial Orders, Movement, Firing, turn 2 the same without
  Deployment, ends at turn 3 Initial Orders; the CPU moves on the polls): player1's orders come from the CPU deciders
  (tests/server/endpoints/orders.php, the record.php recipe) and are POSTed as the client posts them; saveOrders save
  (a TS-shaped draft) / clear, game.php with a draft, mineSweep and gravRotate for the moving unit, autoDeploy, game.php
  and polls with the live activeship as a string, replay for a player and a spectator, logout.
- Checks: HTTP < 500, no PHP error text (Fatal / Uncaught / TypeError / must be of type) in a reply, the JSON
  endpoints parse, and no TypeError / fatal / Uncaught line in /usr/local/var/log/php-errors.log written during the
  run (Debug::error logs there, so a TypeError a page catches and turns into `{"error": ..}` still fails). Game-rule
  error replies are notes (today: gravRotate "no Expert Graviton Controller"). Structure, not numbers: no exact
  values are compared. Response shapes against tests/wire's schemas: not done (the wire corpus already checks the
  same replies from the recorded games).
- Mutation check: `getTacGamedataJSON(.., array $activeship)` (the batch 41 bug) put back -> 31 failures (every lobby
  poll, slot.php, game.php, the turn loop), the TypeErrors listed from the log; restored -> green.
- Base tree: `sh tests/server/endpoints/base.sh` checks base.sh's REF (cda3e6302) out as a worktree, re-points the lab
  at it, generates its static ship files, runs the same suite, re-points back and removes the worktree (~70 s). Green
  on the base tree with the same notes, so the suite's payloads are valid on the original code.
  - COST FOUND THE HARD WAY: re-pointing RECREATES the lab containers, and their /tmp went with them: the evidence
    /tmp/fvtypes39/types.json (and fvtypes37) are gone. base.sh now copies /tmp/fvtypes*/types.json out before the
    re-point and back after. Suites-only evidence regenerated into /tmp/fvtypes41/types.json (collect.sh, no smoke
    games): see the gates line below.
- Typing bugs found: none new on HEAD (batch 41's widenings already in). The first run's mineSweep 500
  (`sweepMines(): Argument #5 ($known) must be of type ?int, string given`) was the suite's own wrong payload (the TS
  sends `known` as a number); the base tree would have taken it (`is_numeric` else 0). Not widened: the client never
  sends a string.
- Not covered: password-protected lobbies (gamelobby.php POST gamePassword), reg.php / chpass.php / changeUser.php /
  profile.php, ladder pages, shipEditor / shipEditorSave / saveShipCustomization, declarations.php, combatLog.php,
  systemCriticals.php, adaptiveArmour / ammo-options pages, fleetchecker.php, pollStats.php, helper pages; the
  Pre-Firing phase (no unit needed it: skipped by the server), a gravRotate / mineSweep that succeeds (needs a
  Graviton Controller / mines), jumps and hangars, two humans submitting in an active game, a game to its end.
- Tool note: merge.php does not create the output directory; collect.sh into a new /tmp/fvtypesNN dir printed its
  counts and wrote nothing (re-run merge.php after `mkdir -p`).
- Gates (lab): endpoint suite green (80 requests, 2 turns, ~18 s) on HEAD and on the base tree; six suites green
  (run, classes, firing, gamedata, touch, scenarios all match); `php -l` clean on the new files; touchcheck 0 over 1,771
  of 1,856. `--check` against the REGENERATED suites-only evidence /tmp/fvtypes41/types.json (9,829 functions;
  fvtypes39 had 10,204 with its smoke games): 0 of 37,674 written types contradicted; the static rule lists 13
  properties "unknown" (PlayerSlot dep* / name / points / slot, DustAndMeteorsRule dust / meteors, MovementOrder
  assigned / requiredThrust, ShipSystem::$individualNotesTransfer): write sites only the lost smoke evidence resolved
  (createGame's slots, map rules). No source changed in this batch, so they are not new; the next batch should rebuild
  smoke evidence (collect.sh with FV_COLLECT_SMOKE, FV_COLLECT_BASE=/tmp/fvtypes41/types.json) before relying on it.
- KNOWN_BUGS: nothing new.
- Time: 18:51 to 19:08 by the host clock, 17 min (reading 5, the suite and its first runs 4, base tree 4, the
  lost evidence and its rebuild 4, gates and notes 3).

## Batch 42: durable evidence with smoke games, the guard rule judged, more entry points by hand (lab instance)

- Ran in the LAB instance (`fvlab-php-1`). No strip: hand types, add-only apply runs, widenings in place (restore.php --widen).
- Evidence, now DURABLE: `tools/strict-types/.evidence/` (gitignored) in the worktree, which the lab sees as
  /usr/src/current/tools/strict-types/.evidence, so a re-point no longer loses it. collect.sh's default output is
  `.evidence/types.json`; merge.php creates a missing output folder (it used to print counts and write nothing).
  Files: types41.json (batch 41's suites-only collect, copied out of the container), **types42.json** (this batch:
  suites + ai-driver + 12 instrumented smoke games at 2 jobs + types41 folded in; 10,013 functions, 11,400 properties,
  65,218 write sites; ~15 min, one OOM kill of a concurrent apply run at the start: do not run apply while classes.php
  collects), check42.txt (the final --check), check42-guard-on.txt / guard42-on.diff (the guard rule's trial), the widen lists.
- The 13 evidence-less properties: 11 resolved by the smoke games (PlayerSlot dep* / name / points / slot,
  DustAndMeteorsRule dust / meteors, ShipSystem::$individualNotesTransfer); the endpoint suite as a collect source was
  not needed. The other 2, MovementOrder::$requiredThrust / $assignedThrust at MovementGamePhase.php:405-406 (attached
  units' moves, which no game reached), are same-named copies from another MovementOrder: SITE_HINTS `keep`.
- The guard rule (ST_GUARD=1) judged with types42 (ST_WHY / the code); 26 params + 3-4 returns:
  - getDefensiveDamageMod p0 (21 declarations, `BaseShip`) fed null at torpedo.php:460: STATIC MISS. applyPhasing's
    `?BaseShip $target` goes through getPhasingShield first, which reads `$target->factionAge`, so null never gets to
    460. Skipped: PhasedGraviticTorpedo::getPhasingShield on ST_SKIP (its `?ShipSystem` return made the receiver certain).
  - DBManager::submitAmmo p3 (`int`) fed `$weapon->firingMode` (int|string|null by the property): REAL by the declared
    property type (mode names exist); widened in place to `int|string|null`.
  - Nebula::offensiveBonus p0, FighterMissions::adjustOffensiveBonus p4 fed FighterFlight::$offensivebonus
    (int|float|null): real by the property type; widened in place, with the returns they pass the value through
    (offensiveBonus / adjustOffensiveBonus / penalised `int|float|null`, penalised p0).
  - PlanetCrackerBeam::prepareFiringOrder p2 (`int`) fed `$fighter->id` (ShipSystem::$id ?int): real by the property
    type; widened to `?int`.
  - EnergyDrainingField getEdfRadius / getEdfBoostedRadius returns (`int`) seeing float: STATIC MISS
    (Enhancements.php:2729 `$system->radius += $enhCount`, an int count the rule reads as int|float). Not fixed: the
    property skip (ST_SKIP $radius / $boostRadiusBonus) keeps them untyped but the guard-made site still joins the read.
  - getDefensiveHitChangeMod returns (`int|float`) seeing string / null / numstr: from ThoughtShield::$defenceMod, written
    from SupportWeapons' reinforceAmount = individualNotesTransfer[0] (client notes). Evidence: int / float only.
    Latent: a string from the client would be a TypeError in strict defensive.php (the TS client sends numbers).
    ThoughtShield::$defenceMod on ST_SKIP; the return check stays open.
  - With the widenings and skips, ST_GUARD=1 still leaves the EDF and getDefensiveHitChangeMod contradictions, so the rule
    STAYS OPT-IN (not turned on by default; the guard-on trial diff was reverted). Next: a property-copy / int-count
    narrowing for `+=` of a foreach'd count, or widen those two hand families.
- Entry points by hand (callers in source/public; the session holds the DB's int id, pages are coercive):
  Manager getGameScenario (`?int`: gamelobby.php's decoded lobby id), markGameUnlocked (`string`: raw `$_GET`, body
  casts), getPlayerDiscordRow / startDiscordVerification (int, string) / verifyDiscordCode (int, string) /
  cancelDiscordVerification / unlinkDiscord / sendDiscordTestPing (profile.php, after its login check), getSavedFleets
  (`?int`: `$_SESSION['user'] ?? null`), getShipOwnership (`int`: saveShipCustomization.php checks is_int),
  submitShipCustomization (int shipid, `string|false|null` json: json_encode or null), the ladder four (`int`). Left:
  getPlayerName (its body tests is_numeric; creategame.php's header() without exit lets a null through), getSystemCriticals
  (any JSON). The apply runs flowed them into DBManager (Discord / ladder / saved fleet / ship ownership helpers) and
  DiscordNotifier::sendTestPing. changeUser.php puts a POST string in the session: fine while pages stay coercive.
- Counts (scripts/untyped-count.php --all): params 1,228 -> 1,198 (95.7% typed), missing returns 290 -> 288 (96.4%),
  properties 456 (unchanged). Strict files 2,863.
- Gates (lab): six suites green (run 17 ok; classes / firing / gamedata / touch / scenarios all match; scenarios on the
  base tree too), endpoint suite green (2 CPU turns), ai-driver 182 decisions 0 not ok, `php -l` clean, `--check` 0
  (0 static) against types42, touchcheck 0 over 1,771 of 1,856, comments.php output unchanged, wire no new groups
  (3 / 12), static ship generation no warnings, restore.php against HEAD 0 lost.
- Not covered by the endpoint suite: profile.php (Discord), ladderstandings.php, saveShipCustomization.php, the
  password lobby (markGameUnlocked): this batch's hand types there are checked by their callers' code only.
- Held-out uninstrumented smoke `smoke.sh 668 24 4` (24 games, 28 factions, avg turn 5.8, max 7, 2 finished): 0 errors,
  0 typing errors, no game died. (A ~5 s `git stash` for the comments.php comparison ran during it: games starting then
  saw the HEAD tree, which is the previous green state.)
- Typing bugs found: none on HEAD; one latent path noted (ThoughtShield defenceMod from client notes as a string).
- KNOWN_BUGS: nothing new.
- Time: 19:09 to 19:41 by the host clock, 32 min (reading 3, evidence collect 16 in the background, guard trial and
  judging 8, entry points 4, gates 6, notes 3).


## Scenarios suite, batch 5: HangarOps and Officers (lab instance, 2026-12-19)

The two largest files the suites barely ran. Two groups added, 24 + 24 = 48 scenarios more: 156 scenarios, 954 runs,
0.7 s, 106 KB of fixtures. Both resolve through the real phase code (scResolve): HangarOps from Hangar::criticalPhaseEffects
in Criticals' pass 2, the officers from rollKills / runRepairs (criticals.php), Firing (planLuckyRolls, rollRedlineLandings)
and the load (pickPosts / apply in onConstructed).

- Harness (lib.php): scGame takes a unit's flight size as a 7th field (`populate()`, as tac_flightsize does; before, every
  scenario flight had one craft); the snapshot adds `removed` (docked / off the board) and `officers` (the ship's officer
  list) only where present; a scenario's `orders` callable (TacGamedata, DBManager) runs after the load with its writes
  kept, its return value snapshotted as `orderResult` (an order judged as it arrives: the gravRotate rotation). Existing
  fixtures re-recorded for `removed` only (docked.json.gz; checked by diff with `removed` / `officers` stripped: all ten
  files identical).
- hangar (24): an Omega's Hangar (26 boxes) and a 6-craft Gamma Starfury flight, the orders as the 'hangarDockOrder' /
  'hangarLaunchOrder' notes onIndividualNotesLoaded reads. Docks: whole, partial (the "- Split" fragment docks), refused
  by heading / hex / speed gap, a full and a nearly full hangar (stash 24 / 21 boxes), an enemy flight, a damaged hangar
  (not enough boxes), a destroyed hangar, the carrier destroyed this turn, an unknown flight id, dock on turn 2 then
  launch on turn 3 ('next'). Launches: whole (resurrected), partial (spawnFragmentFlight / spawnLaunchedKFlight), with a
  direction, an unknown docked flight, two flights in one turn, the default shuttles and an anonymous stash
  (launchAnonymousStash), from a hangar damaged earlier / this turn (eviction, DisengagedFighter, "not enough stored
  craft"), destroyed (the entry evicted: "no such docked flight") and from a destroyed carrier (escape spawn).
- officers (24): officer rows on two Omegas 3 hexes apart: the Engineer's and the Scavenger's repairs (a critical, boxes,
  nothing to repair, the post destroyed earlier: 'disabled'), posts shot at (kill rolls: Technician killed by an
  OffKilled note, Engineer, Helmsman), the officer's ship destroyed, the shooter's Laser Technician / Anticipator /
  four officers, over two turns; the Lucky Captain's four Firing feats armed as the load reads his OffLuck note
  (reroll, sure shot, dodge, escape: planReroll / planSureShot / planDodge / luckyEscape); a Redline Pilot's flight docking
  at a speed gap within, beyond (d20 against the excess: redlineCrash, a ram order) and far beyond its thrust, and the
  same gap without him (refused); the Expert Graviton Controller's rotation (rotateGravitic: the d6, the OffUsed note,
  the MoveLock write), asked twice (refused: already rotated) and without him.
- Typed tree and base tree identical, 0 errors, no TypeError: the HangarOps params batch 40 typed from call sites only
  (the launch / dock helpers) hold on these paths. No source/server change.
- Gameplay, in KNOWN_BUGS.md: the whole-flight dock (processWholeFlightDocks HangarOps.php:6137 -> buildDockBays 6194 ->
  canApproachCarrier 5504 / canShipReceive 5404) has no team check: an enemy flight in the carrier's hex docks
  (hangar/dock-enemy-carrier); the bay-ship dock checks it (2087). Read as intended, not recorded: two 6-craft flights
  launch from one Omega Hangar in one turn (no rate refusal seen); a launch-hangar damaged on an earlier turn still evicts
  on this one (the scenario's stored note was older than the damage, an inconsistent start). Harness limit: an OffKilled
  note is consumed by DBManager's note loop, which scNextTurn does not replay, so officers-next-turn shows the Engineer
  'disabled' (his Engine destroyed) rather than 'killed' on turn 3.
- Gates: six suites green (run, classes, firing, gamedata, touch; scenarios on both trees), endpoint suite ok (80
  requests), `php -l` clean, `--check` 0 contradicted (0 static) against types42, touchcheck 0 over 1,771 of 1,856.
- Coverage (suites, PCOV; per method by reflection over the merged suite dumps): HangarOps.php 960 -> 1,627 of 3,540
  lines (27.1% -> 46.0%), Officers.php 1,037 -> 1,387 of 2,730 (38.0% -> 50.8%); suites without model/ships 54.5% ->
  55.8%. HangarOps: performWholeFlightDock 0 -> 71/90, launchAnonymousStash 0 -> 51/58, spawnFragmentFlight 0 -> 47/47,
  spawnEscapeForBucket 0 -> 46/53, buildDockBays 0 -> 39/41, copyFighterStateToTarget 0 -> 34/93, spawnLaunchedKFlight
  0 -> 30/32, launchWholeFlight 36 -> 66/69, canShipReceive 0 -> 26/33, processWholeFlightDocks 11 -> 33/33,
  canApproachCarrier 0 -> 19/23, chooseEscapees 0 -> 25/25. Officers: rotateGravitic 0 -> 26/34, rollRedlineLandings
  7 -> 26/29, planReroll 0 -> 21/21, repairBoxes 0 -> 18/19, redlineCrash 0 -> 18/18, planDodge 0 -> 17/17, luckyDice
  0 -> 16/17, planSureShot 0 -> 13/13, luckyEscape 4 -> 13/13, criticalQueue 0 -> 13/15, toHitRoll 1 -> 10/10.
- Left, most valuable first: HangarOps' catapult path (processDockOrders / processLaunchOrders -> performLand 0/60,
  performLaunch 0/73, consumeStashesForLaunch 0/62: a superheavy fighter and a catapult ship, CircasianRolassa or a
  Thirdspace carrier), the deploy-start dock (performDeployStartDockFromOrders 0/88, processDeployStartTransfer: the
  Deployment phase's generateIndividualNotes, not a resolution), escapeShedCraft 0/54 (rail / bay shedding), the
  Kirishiac regeneration (applyDockedRegeneration 8/56), integrated / shadow hangars (syncIntegratedStructureCoupling
  14/59, applyDiffuserReabsorption 0/45). Officers: the lobby / fleet-commit pickers (placePoliticalPicks,
  placeQuartermasterPicks / Missiles, placeBallisticPicks, quartermasterRefit, blueprintAnnotations: not resolution;
  a commit-phase harness), Initial Orders' resolveTransfers / saveTransfers and resolveLuckyDisengages (a scInitialOrders
  hook), the Gunner's addPiercingMode / precisionShot (placed per-system rows).
- Time: 20:41 to 20:53 by the host clock (reading 4, coverage baseline 2 (the lab PHP container was OOM-killed once during
  the suites run and restarted by hand), hangar 3, officers 3, gates and coverage 2, notes 1).

## Bug fix: interceptor outputMod sign (2026-12-19)
- InterceptorMkI (and so MkII, Prototype and HeavyInterceptorBattery), FlakArray2 and Particleimpeder subtracted
  `outputMod` in getDefensiveHitChangeMod. Criticals store an output reduction as a negative outputMod, so a reduced
  interceptor got STRONGER. Now `+=`, as every other system does (ShipSystem.php:1582).
- Latent until now: no hit chart, weapon or pre-battle list gives these systems an output critical, so no game was
  affected and no existing snapshot changed.
- Test: the new scenarios group `outputmod` (5 scenarios) puts OutputReduced1/2 on the interceptors by hand. An intact
  Omega's MkII leaves the attacker 65%, one point reduced 70%, two points 75%.
- The same fix is on aava-php-base-casts (01b6aa30d); base.sh REF points at it, so the base tree still compares equal.
- Not changed: an unboosted Particleimpeder with an output critical would return a negative mod (a small bonus to
  the attacker). Unreachable today; clamp at 0 if impeders ever get output criticals.
- FlakArray2 is on no ship.

## Not a bug: GravitonPulsar / PulseAccelerator getPulses (2026-12-19)
- The getPulses switches have no default, but the values they switch on cannot go past the cases:
  - GravitonPulsar's boost level is capped at maxBoostLevel 2 by the client (power.ts:1317) AND the server
    (OrderGuard::powerRights, enforced in InitialOrdersGamePhase: "boosted N times, 2 at most" refuses the orders).
  - PulseAccelerator's turnsloaded is capped at normalload 3 (Weapon::calculateLoading, "if ($newloading > $normalload)").
- Removed from KNOWN_BUGS.md.

## Bug fix: PsionicConcentrator split modes; MedGuidedMissileS EM is not a bug (2026-12-19)
- PsionicConcentrator modes 4 (4Split) and 5 (2Split), added in a2da67f39 (2025-04-16) as Quad / Double with the
  shots split between targets, had no case in getDamage / setMinDamage / setMaxDamage. They hit and drained power
  but dealt 0 damage, and the weapon showed mode 3's 29-54 (avg 42) for them, left over from the previous setter
  call. Now modes 4/5 share the cases of 1/2. Also canSplitShotsArray listed key 1 twice (now 3=>false; same effect).
  Carried by ThirdspaceAttackCraft, ThirdspaceBattleScout, ThirdspaceBattleship and ThirdspaceCarrier.
- Re-recorded: firing (specialWeapons, vsFlight/specialWeapons: PsionicConcentrator only), classes and gamedata
  (thirdspace: mode 4/5 avgDamage 42 -> 13 / Double's). The same fix is on aava-php-base-casts (b76e1f7aa); base.sh
  REF points at it and every suite matches on the base tree.
- MedGuidedMissileS mode 3 (Electromagnetic) has no getDamage case either, but by design: its description lists
  only effects, and the firing snapshot shows them applied (0 damage, +4 critical roll on a hangar). Only the
  CylonPillager carries it. Removed from KNOWN_BUGS.md with the Psionic entry.

## Bug fix: Nexus charge cannons against EM-resistant targets (2026-12-19)
- NexusLightChargeCannon and NexusChargeCannon getSystemArmourBase returned the undefined `$armor` when the target
  is EM-resistant (Advanced Armor, or a mine). Manager's error handler turns that warning into an exception, so on
  the live server the firing could not resolve: any Qom Yomin or Makar ship firing a Light Charge Cannon at a
  Shadow, Thirdspace or other Advanced Armor unit, or at a mine, stalled the game (it stalled a smoke game).
- Now such a target keeps its full armour (the parent's value), and every other target is treated as 1 lower,
  as the weapon's description says. NexusChargeCannon is on no ship.
- Test: new scenarios group `emarmour` (a Makar Sraeloon Refit 2 Rail's two Light Charge Cannons at a Shadow
  Destroyer: full armour, e.g. BioThruster 5; at an Omega: HeavyLaser 4 treated as 3). On the old code the
  Shadow scenario throws "Undefined variable $armor" on every seed.
- The same fix is on aava-php-base-casts (5fbaad2c7); base.sh REF points at it and every suite matches there.

## Bug fix: weapons that threw when fired at a fighter flight (2026-12-19)
Each can legally target a flight (no null fighter fire control), and each then read a system flights do not have; on
the live server the exception stops the firing step, so the turn cannot resolve (a CPU smoke game hit the Trek one).
- Trek ion disablers (TrekIon::causeTemporaryShortage: Fighter, Early Fighter, Light and Medium Disabler) drained the
  target's Reactor: a flight has none, so the drain is skipped and the hit does its damage.
- LightMolecularDisruptor (fighter weapon) cut the facing Structure's armour after 3+ hits: a flight has no Structure,
  so the cut is skipped.
- GrapplingClaw (18 ship files) delivered marines through the target's CnC. The user's ruling: claws attach to ships
  only. Its fighter fire control is now null, like Marines, so the page offers no flight; the server refuses a posted
  order ("Grappling Claws cannot attach to fighters", needed 0). The ship data window's fire control now reads
  "-/0/0" (10 factions' classes and gamedata snapshots re-recorded for that line only).
- Tests: the firing suite's vs-flight runs of the three weapons now record their damage instead of an error (the
  claw's dropped out of that run, as it no longer allows fighters); new scenario claw-at-flight-refused. Same fixes on
  aava-php-base-casts (c72f20762); every suite matches there.

## Bug fix: Nexus microsats' ramming attack had no id (2026-12-19)
- BrixadiiGunSat, DalithornMicrosat and DalithornMicrosat (Refit) added each craft's RammingAttack after
  `addSystem($fighter)`, which is where a craft's systems get their ids, so the ram's id stayed null and
  `stripForJson` threw ("enhancementOptions" on null): a game with one of these flights could not be sent to the
  client. Every other fighter (a scan of all ship files: only these three differed) adds it first; these now do too.
- No saved game can hold these craft (they never serialized), so the renumbering breaks nothing.
- Tests: the gamedata suite had stored the throw as the three classes' expected error; it now records their game JSON.
  The classes snapshots gain the ram's ID. Same fix on aava-php-base-casts (8f9be2a3e).

## Not a bug: TrekShieldProjection `$toReplenish` (2026-12-19)
- Batch 29 listed `$toReplenish` as possibly undefined in TrekShieldProjection::criticalPhaseEffects. It is set to 0
  at the top of the method (since the class was written, 2021), in the Kelly variant too: the note misread it.
- New scenario hooks/trek-shield-no-projectors (a Vulcan Shran with every projector destroyed, under fire) pins the
  case down: no error, and the projections do not regenerate (18 regeneration rows over the 6 seeds of trek-shield,
  0 here); the shield does not fall either (that branch is commented out on purpose).

## Bug fix: Ipsha carriers used the generic shuttle (2026-12-19)
- melkorium added ShuttleIpsha (f4d48e069, 2026-05-31) but not its line in HangarOps::$factionShuttleMap, so Ipsha
  carriers filled spare hangar space with the generic Shuttle (defence 8/10, thrust 3) instead of ShuttleIpsha (9/9,
  thrust 5). The image was right either way (Shuttle::getImage picks it by faction), which hid it. Now mapped. Every
  other shuttle class is in the map; the minesweeping ones resolve by name, and Ipsha has none of its own.
- Tests: new scenario hangar/launch-default-shuttles-ipsha (an Ipsha Ring Base launches its default shuttles:
  ShuttleIpsha; the old code fails it); the ipsha gamedata snapshot re-recorded (the Ring Base's hangar contents now
  hold ShuttleIpsha). Same fix on aava-php-base-casts (a93e6cbb2).

## Bug fix: marines captured a ship with no attackers left (2026-12-19)
- doCaptureMission fights the round with the capture parties still aboard, ends the ones the defenders kill
  (turnend = this turn), then calls checkShipCaptured, which counted every CaptureShip / CaptureShipElite critical ever
  placed. When the last defenders and the last attackers fell in the same round, the ship was captured anyway.
  checkShipCaptured now counts the parties still aboard, as doCaptureMission does: a mutual wipe-out leaves the ship
  uncaptured. Parties lost in earlier turns never mattered (the check runs only with a party aboard).
- Test: scenarios marines/capture-two-parties seed 3 ("2 attackers eliminated 2 defender(s). 2 defenders eliminated
  2 attacker(s).") re-recorded on purpose: no ShipDisabled, no "Captured" order. The other capture runs still capture.
  Same fix on aava-php-base-casts (c2b90c15d).

## Bug fix: two Gravity Nets both moved a ship (2026-12-19)
- The rule is the weapon's own ("Only ONE Gravity Net may affect a ship per turn, though more may be fired at it";
  Standard: the largest Move Distance wins, Priority beats Standard). The nets resolve one by one, and each net that
  hit picked the winner among the nets that had hit SO FAR, then moved the ship: a weaker net resolving first moved it,
  and a stronger one moved it again. The final hex was always the winner's; the ship just had two moves (and a
  Pre-Firing shot between the two nets saw the in-between hex).
- The user's choice (option A of two): a net that supersedes an earlier net's move REPLACES that move, in memory and in
  the database (new DBManager::replacePrefireMovement, an UPDATE of the earlier 'prefire' row, found by its value - the
  earlier net's gravitic fire order id), instead of adding a second; the earlier net's note now reads "Superseded by a
  stronger Gravity Net". The ship still moves as soon as a net hits. (Option B, moving once after all nets have fired,
  was declined: Pre-Firing shots fired with the nets would then see the ship where it started.)
- Tests: scenarios gravity/gravnet-two-nets seed 1 re-recorded on purpose: one forced move, to the winning net's hex
  (6,1), an INSERT then an UPDATE, and the superseded note. The UPDATE was run once on the lab MariaDB (0 rows on a
  missing row, no error). Same fix on aava-php-base-casts (3107338f9).

## Bug fix: marines rescue on a captured ship (2026-12-19)
- doRescueMission on a captured ship wrote "marines automatically complete rescue mission!" but never ended the
  mission, so the line came back every turn and the party never went back to its pod. Now the rescue is complete: the
  mission ends and the party returns to a pod; with no pod free it stays aboard (as checkShipCaptured's other leftover
  parties do), and the note comes once, on the capture turn.
- criticalPhaseEffects ran a marine mission that had ended earlier in the same phase: checkShipCaptured sends all but
  one party back to its pods (turnend = this turn), then a rescue party further down the critical list still acted.
  The mission loop now skips ended missions (turnend set and not after this turn). Missions ended in earlier turns
  were never loaded (DBManager's critical query), so only same-phase endings were affected.
- Tests: scenarios marines/capture-no-defenders (the extra rescue note gone) and rescue-captured (mission ended,
  "Marines return to pod") re-recorded on purpose; new rescue-captured-no-pod (captured an earlier turn, no pod: no note)
  and rescue-captured-this-turn-no-pod (the note once, "No pod free: they stay aboard"). Same fix on
  aava-php-base-casts (b32ee0289).

## Bug fix: Wreak Havoc roll 1 capped its damage by the C&C (2026-12-19)
- doWreakHavocMission runs on the C&C (the party's critical sits there); roll 1 deals d6 to a random primary system, but
  capped the d6 with `$this->getRemainingHealth()` - the C&C's boxes. applyMarineDamage then capped by the hit system's
  boxes, so the log could name more damage than dealt, and a damaged C&C cut the damage to every other system. It now
  caps by the hit system's boxes: log and damage agree.
- Test: new scenario marines/wreak-havoc-damage-damaged-cnc (roll 1 forced: an elite party against a Poor Crew of 9;
  the Omega's C&C down to 1 box): the full d6 lands (3-6 on four seeds; the old code dealt 1 on each); a hit on the C&C
  itself stays capped at its last box. No existing seed rolled 1, so nothing else changed. Same fix on
  aava-php-base-casts (57b579b75).

## Bug fix: an enemy flight could dock in a carrier (2026-12-19)
- The flight dock paths (whole-flight, processWholeFlightDocks -> buildDockBays, and the catapults', processDockOrders
  -> canShipReceive) both run canApproachCarrier, which checked hex, heading, speed and the carrier's pivot/roll but
  never the team; the bay-ship dock (canBayShipDock) already refused "not a friendly carrier". The page offers only own
  flights, but the server trusted the dock note, so a crafted request docked an enemy flight. canApproachCarrier now
  refuses a flight of another team with the same reason (an ally on the same team still docks, as with bay ships).
- Test: scenarios hangar/dock-enemy-carrier re-recorded on purpose: the dock fails ("fail:2:6:not a friendly carrier")
  and the flight stays on the board. Same fix on aava-php-base-casts (f8ed73cb1).

## Robustness: Manager catches and the active-ship check (2026-12-19)
- `catch(Exception)` in Manager: done since batch 19 for the 9 catches that guard a transaction or the player lock. The 9
  left only turn an error into a JSON reply and hold no lock or transaction; a PHP Error past them reaches global.php's
  exception handler, which logs it and still answers JSON with the log id (status 500). Entry removed, nothing changed.
- The submit's active-ship check (`$activeship != $gdS->activeship && array_diff(...)`) threw a TypeError (a 500)
  whenever a side was not an array: a ship id against a list, -1 against a list, or two different ship ids. The page
  posts back the game's own value, so play never hit it; a smoke run did. Now OrderGuard::activeShipMismatch turns both
  sides into id lists (-1 = none; a JSON string is decoded) and rejects when a ship the game has active is missing from
  the post, with the intended "Active ship does not match".
- Test: tests/server/endpoints/activeship.php (run by the endpoint suite): 15 shapes, all answered without a TypeError;
  the old expression in its place throws on 9 of them. Same fix on aava-php-base-casts (33f18a14d); the endpoint suite
  passes on both trees.

## Fix: the CPU's OSAT turn posted in the TS client's shape (2026-12-20)
- ShipMover::rows() posted an OSAT's free turn as the legacy page did: requiredThrust 0 (a number) and assignedThrust
  [null]. The TS client posts [] and [] (it dropped the 0 because thrust code over the row threw on .slice). The server
  accepts both (movement validation skips a non-array requirement), and no human client runs thrust code on a CPU OSAT,
  so nothing broke - but the 0 was stored and any later loop over a stored row's thrust would warn, which this server
  turns into an exception. The CPU now posts [] and []. The legacy shape still has to be accepted: recorded game
  game4548-turn5 holds a human's GOD Heavy Satellite turn in it.
- "Fixing it changes the AI tapes" no longer held: no recorded game has a CPU OSAT turn; nothing was re-recorded.
- Test: tests/server/endpoints/osatturn.php (run by the endpoint suite; self-contained, as base.sh runs the suite on the
  pre-typing tree, which has no scenarios): a CPU mover turns a GOD Heavy Satellite (Alpha) right and left and the
  posted row is checked; the old code posts 0 and [null] and fails it. Same fix on aava-php-base-casts (fe59eef4a).

## Fix: a cloaked ship's Trek shield doProtect (2026-12-20)
- TrekShieldProjection::doProtect and TrekShieldProjectionKelly::doProtect returned 0 (an int) when the ship is cloaked;
  ShipSystem's damage code reads the answer as ['dmg'] / ['armor'], so it would have warned (an exception on this
  server) and lost the damage. Unreachable in play: doesProtectFromDamage gives 0 when cloaked, and
  getSystemProtectingFromDamage skips a protector worth less than 1, so a cloaked projection is never chosen. Now both
  return damage and armour unchanged (no protection), in the shape the caller reads. doesProtectFromDamage keeps its 0.
- Test: tests/server/endpoints/cloakedshield.php (run by the endpoint suite): a cloaked Vulcan Shran and a Kelly
  Constitution, each projection's doProtect on 10 damage / 2 armour gives exactly that back; the old code returns 0 for
  both. Same fix on aava-php-base-casts (e336056ed). No snapshot changed.

## Closed: the validateExtendedTurn tripwire (2026-12-20)
- The tripwire (handlers/movement.php, log-only for good) notes a cancelled extended turn when no thruster or engine took
  a critical or was destroyed since the begin. Seen once in smoke games 26 and 200; reruns roll other dice.
- Probe over every ship class (10,962 begins at speeds 5, 8 and 12, both ways): 176 begins owe more than next turn's
  thrusters or engine can ever pay (a Salbez Avrtz at 12: thrust; a Calacca at 12: thrusters) and would trip it. The
  CPU's search drops exactly those 176 (ShipDecider::candidates, ShipMover::extendedPayableNextTurn, since stage T9).
- What is left is what that test says it cannot foresee: this turn's Fire phase. Criticals and destroyed thrusters there
  the tripwire excuses; a change of WHICH thrusters must pay with no critical (a ship turned or moved by an enemy - a
  gravity shifter, a gravity net - so it now flies backwards and the retros do the mains' job) it does not. An honest
  cancellation, logged: not a game bug. Entry removed; nothing changed in the server.
- Test: tests/server/endpoints/extendedturn.php (run by the endpoint suite): a Salbez Avrtz at speed 12 can begin an
  extended turn it cannot complete, and no candidate plan begins one; an Omega at 12 (the control) gets extending plans.
  With the filter removed the check fails (6 doomed plans).

## Removed from KNOWN_BUGS: NexusChargedPlasmaGun's boost (2026-12-20)
- getBoostLevel's sum is commented out, so a boost would buy no dice and no cooldown - but no ship carries the gun: the
  only one that did, the playtest Velrax Jump Carrier, swapped it out in 2021-03 (dff31d40a); the class was last touched
  in 2023-01 ("temp"). NexusHeavyChargedPlasmaGun (its sum intact) is on no ship either. Nothing for players to notice;
  left to Geoff (the Nexus author). Nothing changed in the code.
