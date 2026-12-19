# Hand-typing candidates (after batch 26, 2026-12-18; batch 27 did 1, 2, 17, 18, 20-22, batch 28 did 3-7, 9, 25, 26, 32, batch 29 did 14, 24, 28-31, batch 30 did 11 (params), 15, 19, batch 31 did 23 (already typed) - marked DONE)

## Next (after batch 42): start here
Batch 42 rebuilt the evidence with 12 smoke games into tools/strict-types/.evidence/types42.json (durable, gitignored;
collect.sh's default output now), judged the guard rule's contradictions and typed 15 more entry-point params by hand.
Untyped now: params 1,198, returns 288, properties 456. `--check` 0 against types42.
- Guard rule (ST_GUARD=1, still OFF): after batch 42's widenings / ST_SKIPs two groups remain (findings batch 42):
  EnergyDrainingField getEdfRadius / getEdfBoostedRadius `int` returns (Enhancements.php:2729 `+= $enhCount`, an int
  count the rule reads as int|float: teach certainKinds the count, or widen to int|float), and the getDefensiveHitChangeMod
  `int|float` returns via ThoughtShield::$defenceMod (client notes: widen, or a SITE_HINT for SupportWeapons' writes).
  Then turn it on (`getenv('ST_GUARD') !== '0'`), apply add-only, --check 0. Trial diff: .evidence/guard42-on.diff (~31
  params, 12 returns).
- Entry points: 30 "called outside" left (MoveLock save / get, DBManager::leaveSlot, HelpManager, ShipLoader::getAllShips,
  getPlayerName (is_numeric body), getSystemCriticals (any JSON), submitFleetForCpuSlot p4); 138 "named in a string
  literal", many false positives: the method name in an exception message or an array key ("playerSlots",
  'submitSavedDamageRows' as a log tag): a rule that ignores strings that are array keys / message arguments would free them.
- The endpoint suite does not reach profile.php, ladderstandings.php, saveShipCustomization.php or the password lobby:
  add them before typing more there.

## Next (after batch 41): start here
Batch 41 typed the AJAX entry points by hand (Manager / ChatManager, 86 params), made "called outside" class-aware for
`Name::m(` calls (46 params flowed into DBManager), and the first LIVE check found and fixed pre-existing boundary
TypeErrors (getTacGamedataJSON / getTacGamedata / isNewGamedata turn + activeship, Debug::clientMessage Throwable).
Untyped now: params 1,228, returns 290, properties 456.
- Live checks catch what suites and smoke cannot (they call Manager directly): repeat the curl flow after any
  entry-point or controller typing (batch 41 findings list the endpoints).
- Guard rule (ST_GUARD=1, off): worth ~31 params + 6 returns, blocked by 26 contradictions on older families (all
  getDefensiveDamageMod p0, getDefensiveHitChangeMod returns, EDF radius returns, submitAmmo p3, offensiveBonus nulls).
  Judge each with ST_WHY; widen the real ones in place, find why the static rule sees string in getDefensiveHitChangeMod.
- Remaining entry points: 48 "called outside" (MoveLock, ShipEditorSaving, ShipCustomization::validate, CpdScanRegistry,
  AssetLoader, Discord / ladder Manager methods, getSystemCriticals, submitShipCustomization) and 138 "named in a string
  literal" (dispatch tables / call_user_func): same method as batch 41.
- `$amount`: EWentry / PowerManagementEntry evidence already has a float, so typing the family int|float breaks 8 int
  returns that sum it (getDEW, getOEW, getEWbyType, ...): decide whether EW amounts can really be float first.
- Estimate: entry points + guard rule ~150-200 params, 20-40 returns; ceiling as after batch 40.

## Next (after batch 40): start here
Batch 40 added definite assignment in if/switch/try arms and loop-body locals to certainLocal (6+1 returns, 72 params,
mostly HangarOps), evidence-free property inference from certain write sites (22 properties, 2 returns behind them) and
the param buckets (apply.php ST_PARAM_WHY). Untyped now: params 1,360, returns 290, properties 456.
- Params (1,342 seen by the class walk): 856 never ran with an uncertain argument (local 450, untyped param 243,
  `$x->p` 71, array read 65, `$x->m()` 10); 180 called outside source/server; 138 named in a string literal; 53 by
  reference; 41 ran with more than 3 kinds; 30 no call site. Every param that ran is typed except the 41 and by-ref.
  Ideas: (1) the 243 "untyped param" arguments are chains: typing the outer method types the inner; a fixed point
  already runs, so what is left starts at a method called from outside (180) or by name (138): hand-type those roots
  (the AJAX entry points in source/public and the `call_user_func` / `$fn()` dispatch tables) and re-run; (2) foreach
  values (most of the 450 locals): an `@var` / typed-array source does not exist in PHP, so only `instanceof` guards
  (`if (!$x instanceof Ship) continue;`) could make them certain: a narrowing rule in certainLocal; (3) new evidence:
  scenarios for HangarOps (it never runs in the suites; 29 of this batch's params are from it, typed from call sites only).
- Properties: 125 evidence-backed families / 219 declarations still blocked (ST_BLOCKERS): "no type for the kinds" 31 /
  62 (mixed by hand only where it is any kind), `$amount` via Manager.php:1124 and ElintModules.php:273 (13 declarations
  each: SITE_HINTS with the real receiver), "no evidence for a redeclaration" 29 / 30.
- Returns (290): the B bucket ("never ran, uncertain return") is ~220 and follows the params and properties above.
- Ceiling: what never runs and is reached only from outside source/server or by name stays untyped without evidence or
  hand work: roughly 300-400 params, ~150 returns and ~150 properties. Tooling can still reach perhaps 150-250 params,
  40-60 returns and 30-60 properties.

## Next (after batch 39)
Batch 39 emptied the "body may end without a value" bucket (explicit-null.php + the trailing-Nop fix in terminates():
104 returns), typed for-loop counters (6 returns, 3 params) and folded 12 more smoke games (48-59) into
/tmp/fvtypes39/types.json in the lab (the newest evidence: suites + scenarios + ai-driver + smoke games 0-59). Untyped
returns now 298. The buckets (ST_RET_WHY), largest first:
- B. "Never ran, uncertain return" (~230): local / param 123, array read 22, ternary 20, function call 19, `$x->m()` 13,
  `$this->p` 10, `$x->p` 8, static call 7. Ideas: (1) certainLocal for locals defined in both arms of an if/else or
  before a loop but written inside it with certain values (it needs the first top-level mention to be a plain
  assignment); (2) the `$this->p` / `$x->p` ones read untyped properties: typing the property first unlocks them; (3)
  new evidence: write scenarios for HangarOps, Officers, AutomatedMovement, DBManager / Manager helpers (the largest
  files), since smoke games 48-59 added only 4 methods.
- C. "Kinds not expressible" (36): more than 3 members; mixed by hand only where the value really is any kind.
- Constructors: unchanged (MultiBombRack / MultiDefenseLauncher, Enveloper, AdvParticleBlastGun, CombatTransporter).
- More smoke evidence gives little now; held-out rounds on numbers >= 620 (596-619 were held-out in batch 39).

## Next (after batch 38)
Batch 38 measured why the untyped returns are left (apply.php `ST_RET_WHY=<file>`), typed the parents whose overrides were
already typed (31), and the constructors ctor-why listed (15). Evidence: still /tmp/fvtypes37/types.json in the lab (suites +
scenarios + smoke games 0-47): batch 38's smoke collect (games 48-71) died with the container (exit 137, the container
restarted, so most likely the Docker VM ran out of memory) after the suites, so nothing was applied from it. The return buckets after batch 38 (408 untyped, 396 bucketed; the rest are traits /
functions outside the class walk):
- A. "Body may end without a value" (126, + 7 parents blocked by such an override): a bare `return;` or a fall-through
  end next to value returns. Typable only with a code edit that keeps behaviour: `return;` -> `return null;` and an
  explicit `return null;` at a reachable end, then `?T` from the evidence (+ null). A tool (AST: reachable end, bare
  returns), with the same gates; check the evidence has the value kinds (TypeRec records only `return expr;`).
- B. "Never ran" (about 200): every `return` must be certain. The biggest shape is a local / param (112): certainLocal
  cannot place it (written in a loop / branch, or an untyped param). New evidence (scenario groups, smoke) moves these
  to the evidence path; HangarOps (28), Officers (22), AutomatedMovement (13) are the largest files.
- C. "Kinds not expressible" (33): more than 3 members or an `other` kind (Officers index helpers returning
  int|false|..., getStructureSystem). mixed by hand where the value really is any kind, else leave.
- Constructors: ctor-why's leftovers are only "not passed plainly" (MultiBombRack / MultiDefenseLauncher $launcherType /
  $base, Enveloper $aftFacing, AdvParticleBlastGun $startArc2 / $endArc2) and CombatTransporter $elite (parent untyped).
- More smoke evidence (open): `FV_COLLECT_SMOKE=24 FV_COLLECT_SMOKE_FIRST=48 FV_COLLECT_SMOKE_JOBS=2
  FV_COLLECT_BASE=/tmp/fvtypes37/types.json` (2 jobs, not the default 4: see batch 38), nothing else heavy on either
  instance meanwhile; held-out rounds on numbers >= 596 (572-595 were held-out in batch 38).

## Next (after batch 37)
Batch 37 added the scenarios suite to collect.sh, reused batch 35's smoke evidence through merge.php's base argument
(`FV_COLLECT_BASE`), and typed the 32 touch-veto params (ST_NO_TOUCH_VETO=1). Evidence: /tmp/fvtypes37/types.json in the
lab (suites + scenarios + smoke games 0-47). Counts in STRICT_TYPES_FINDINGS.md batch 37.
- A. The return pass-through tool: measure which of the 439 untyped returns have evidence and why retPlan leaves them;
  write the tool for the largest reason (still open).
- B. Constructors (ctor-why): PlayerSlot `$surrendered`, MovementOrder `$heading` / `$facing`, Ballistic `$facing`,
  cricialClasses `$forInfo` / `$turnend`; the coercive files' 27.
- More smoke evidence: collect with `FV_COLLECT_SMOKE=24 FV_COLLECT_SMOKE_FIRST=48 FV_COLLECT_BASE=/tmp/fvtypes37/types.json`
  (~13 min + 5), then a held-out round on numbers >= 572 (500-571 were used as held-out in batch 37).
- Every new scenario group (scenarios batches 5+) is new evidence: re-collect without smoke (4.5 min) with the base.

## Next (after batch 34)
Batch 34 collected 48 games (29 min) and measured, but did not apply, the null widening (time box). See
STRICT_TYPES_FINDINGS.md batch 34 for the ST_SKIP list and the ST_MAYNULL_CALLS sample.
- 0. Apply the null widening (batch 33's item 0), split over two batches so each fits 45 minutes:
  - batch A (no collect: reuse the evidence if /tmp/fvtypes34/types.json is still there, else collect suites + 24
    games): hand-widen the flagged ST_SKIP families FIRST (list in findings batch 34; `?T` / `T|null`), then
    `ST_MAYNULL=1` strip + re-apply until `--check` is 0, flip the default in assign.php maybe()
    (`getenv('ST_MAYNULL') !== '0'`, off switch ST_MAYNULL=0), README; gates without the smoke round.
  - batch B: the held-out uninstrumented smoke round (300+48) and the touch accept work.
- ST_MAYNULL_CALLS: decided OFF (batch 34 sample: the callers exclude null before the call; the rule has no narrowing).
- 0a / 0b as below.

## Next (after batch 33)
Batch 33 measured the possible-null rule (assign.php, opt-in ST_MAYNULL=1: 716 params / 19 returns to widen; with
ST_MAYNULL_CALLS=1 1,139 / 42), fixed the smoke lobby (human slots 50,000 points) and applied smoke games 24-47
(+46 params, +18 returns). Counts in STRICT_TYPES_FINDINGS.md batch 33.
- 0. Apply the null widening: `ST_MAYNULL=1` on every --check / --strip / apply run of the loop (collect /tmp/fvtypes
  first: suites + FV_COLLECT_SMOKE games 0-47 keep the smoke types), strip + re-apply until 0, the touch accept work,
  then make ST_MAYNULL the default (flip the getenv in maybe()). Hand types on ST_SKIP that it flags: widen by hand.
  Then decide ST_MAYNULL_CALLS (the extra ~420 params are lookups the callers check: probably on).
- 0a. More smoke evidence (games 48+), each round with a held-out uninstrumented round on different numbers.
- 0b. Retype ShipSystem::$individualNotesTransfer and HyachComputer::$allocatedBFCP (stripped: unknown write sites
  ShipPayload.php:319, baseSystems.php:13291): SITE_HINTS.

## Next (after batch 32)
Batch 32 fixed the 8 --check contradictions (3 FireOrder::$firingMode SITE_HINTS; item 33 done: the $firingMode
families int|string|null), added smoke games to collect.sh (FV_COLLECT_SMOKE) and typed ~350 params / 70 returns from
24 games, the private getBoostLevel pairs (C, first part). Counts in STRICT_TYPES_FINDINGS.md batch 32.
- 0. More smoke evidence: collect with FV_COLLECT_SMOKE=24 FV_COLLECT_SMOKE_FIRST=24 (then 48, ...): each 24 games
  ~13 min. Every round: strip / re-apply loop, then the touch accept work, then an uninstrumented smoke round over
  DIFFERENT game numbers than the evidence (the evidence games pass by construction).
- 0b. Tool gap found by the smoke round: the static rule counts only a certain null at a call site; a ternary / `??`
  with a null arm should widen a param to nullable (BoardingDecider's section). Make the call-site rule join a
  POSSIBLE null (as batch 19 did for floats), then strip + re-apply and see what widens.
- A. Still open: the return pass-through tool and the property tool. Measure which of the 497 untyped returns have
  evidence and why retPlan leaves them; write the tool for the largest reason.
- B. Constructors left (ctor-why): PlayerSlot `$surrendered`, MovementOrder `$heading` / `$facing`, Ballistic `$facing`,
  cricialClasses `$forInfo` / `$turnend`; the coercive files' 27.
- C. Then `getDamageMod` #0, `createLoiteringMine`, `checkStealthNextPhase`, `removePowerEntriesForTurn`, the DBManager /
  Manager handler pairs (`saveOrders`, `submitChatMessage`, `changePassword`, ...).
- D. The never-ran handlers (`checkForCollisions`, `getTempBearing`, `getOverkillSystem`, `createGame`).
- E. Properties (486): item 34 (`$boostEfficiency`), 35-37.
- The 46 touch-veto params: `ST_TOUCH_VETO_LIST=/tmp/veto.txt` on an apply run lists them; check each veto is a
  made-up argument, type them, accept the made-up case in accepted.json with a reason.

The 40 places where one hand decision would type the most of what the tooling cannot reach. Counts: declarations of the
family left untyped (U) and of those, how many never ran (NR). "Family" = every override / redeclaration of the name.
How to apply a hand decision: a SITE_HINTS entry (assign.php) when a write site blocks a property; otherwise type the
root declaration by hand, put the method on ST_SKIP (apply.php) and let the apply runs carry it to the callers.

## Returns (by method family)
1. DONE (batch 27) `getDamage` return, U 101 / NR 29 - source/server/model/weapons/molecular.php:35 (FusionCannon). Overrides return dice
   sums, `floor()`s and literals; the never-ran ones block the family's return plan. Decide `int|float` for the family.
2. DONE (batch 27) `stripForJson` return, U 27 / NR 22 - source/server/model/ships/ShipClasses.php:959 (BaseShip). Returns a stdClass
   built in place; overrides with no evidence. `stdClass` (or `object`) by hand.
3. DONE (batch 28) `rollPulses` return, U 13 / NR 12 - source/server/model/weapons/missile.php:1551 (AmmoMissileRackS). Dice results; never ran.
4. DONE (batch 28) `testCritical` return, U 10 / NR 7 - source/server/model/weapons/missile.php:131 (MissileLauncher). Returns `$crits`
   (an array of criticals) from parent; untyped call chain.
5. DONE (batch 28) `getDefensiveDamageMod` return, U 10 / NR 9 - source/server/model/weapons/defensive.php:728 (FtrShield). Shield
   numbers (`$this->output`, untyped, 5 kinds) - int|float.
6. DONE (batch 28) `getDefensiveHitChangeMod` return, U 9 / NR 7 - source/server/model/weapons/defensive.php:50 (InterceptorMkI). As 5.
7. DONE (batch 28) `getInterceptionMod` return, U 9 / NR 7 - source/server/model/weapons/defensive.php:540 (Interdictor). int|float.
8. `getSystemArmourBase` return, U 7 / NR 6 - source/server/model/weapons/gravitic.php:2758 (GraviticMine). Armour ints
   read through untyped receivers.
9. DONE (batch 28) `getPulses` / `calculateRangePenalty` returns, U 6+6 / NR 3+3 - source/server/model/weapons/missile.php:1522, 1683.
10. (batch 32: the private pairs done) `getBoostLevel` return, U 5 / NR 5 - source/server/model/weapons/customSW.php:76 (SWRayShield). Counts boosts: int.
11. `getSpecialAbilityValue` return, U 5 / NR 5 - source/server/model/systems/baseSystems.php:19 (Jammer). Mixed by design
    (bool / int / array per ability): leave, or `mixed`.
12. `calculateLoading` return, U 4 / NR 3 - source/server/model/weapons/specialWeapons.php:13318 (LightningArray). WeaponLoading|null.
13. `getTurnsloaded` / `getDamageMod` returns, U 4+4 - source/server/model/weapons/weapon.php:931, 3358 (Weapon).
14. DONE (batch 29) `doesProtectFromDamage` return, U 4 / NR 3 - source/server/model/weapons/customTrek.php:1228 (TrekShieldProjection);
    batch 26 stripped its `$p3` int (FighterFlight.php:893 / ShipClasses.php:3151 may pass a float).
15. DONE (batch 30: dead, getSystemArmourBase's types, int) `getSystemArmourStandard` return, U 3 / NR 3 - source/server/model/weapons/matter.php:403 (PairedGatlingGun) - `return 0` with
    untyped siblings.
16. `getOutputOnTurn` return, U 3 / NR 3 - source/server/model/systems/baseSystems.php:12568 (NexusLCVController).

## Parameters (by method family and position)
17. DONE (batch 27) `getDamage($fireOrder)`, U 721 / NR 188 - source/server/model/weapons/molecular.php:35. Always a FireOrder (some
    callers pass null in previews?): `?FireOrder` would type 721 params in one decision - the single largest win.
18. DONE (batch 27) `setAmmo($firingMode, $amount)`, U 42+42 / NR 38 - source/server/model/weapons/missile.php:120. Both int (DB int
    columns, JSON ints; batch 26 SITE_HINTS already rely on `$amount` int).
19. DONE (batch 30: ?array; the call-site unknown-receiver rule keeps BaseShip's string ability names out) `getSpecialAbilityValue($args)`, U 35 / NR 34 - source/server/model/weapons/gravitic.php:925. Always an array: `array`.
20. DONE (batch 27) `fire($gamedata, $fireOrder)`, U 26+26 / NR 26 - source/server/model/weapons/customEscalation.php:845 (EWHETLaser).
    The other `fire` overrides are `TacGamedata $gamedata, FireOrder $fireOrder` already; these 26 just never ran.
21. DONE (batch 27) `getDefensiveHitChangeMod($target, $shooter, $pos, $turn, $weapon)`, U 23x5 / NR 16 - source/server/model/weapons/defensive.php:50.
    BaseShip, BaseShip, OffsetCoordinate|null, int, Weapon: 115 params.
22. DONE (batch 27) `getDefensiveDamageMod(...)` same five, U 23x5 / NR 17 - source/server/model/weapons/defensive.php:59. 115 params.
23. DONE (already typed, found batch 31) `fireDefensively($gamedata, $interceptedWeapon)` `#1`, U 16 / NR 16 - source/server/model/weapons/gravitic.php:133. Weapon.
24. DONE (batch 29) `getPrice($unit)`, U 16 / NR 4 - source/server/model/weapons/ammoWeapons.php:437. BaseShip.
25. DONE (batch 28) `getExtraPulses($needed, $rolled)`, U 14+14 - source/server/model/weapons/missile.php:1537. int, int.
26. DONE (batch 28) `getPulses($turn)` / `rollPulses($turn, $needed, $rolled)`, U 12+36 - source/server/model/weapons/missile.php:1522, 1551. int.
27. `checkIsFighterUnderShield($target, $shooter, $weapon)`, U 11+11+10 - source/server/model/weapons/defensive.php:383.
28. DONE (batch 29) `canFreeInterceptShot(..., $shooter, $target, ..., $firingWeapon)`, U 11+11+10 - source/server/model/weapons/defensive.php:521.
29. DONE (batch 29) `onDamagedSystem(..., $damage, $armour)`, U 11+11 / NR 11 - source/server/model/weapons/customBSG.php:1410. Weapon::onDamagedSystem
    already says `int|float $damage, int|float $armour`; these overrides never ran.
30. DONE (batch 29) `calculateHitBase($gamedata, $fireOrder)`, U 10+10 - source/server/model/weapons/specialWeapons.php:11621. TacGamedata, FireOrder.
31. DONE (batch 29) `doProtect(...)` positions 3, 5, 6, 7, U 8 each - source/server/model/weapons/defensive.php:1019 (ThirdspaceShield).
32. DONE (batch 28) `testCritical($ship, ...)`, U 7 / NR 7 - source/server/model/weapons/missile.php:131. BaseShip.

## Properties (by family)
33. DONE (batch 32: int|string|null, 3 SITE_HINTS) `ShipSystem::$firingMode`, 128 declarations - kinds int,null,string,bool,array: 5 kinds, over the union limit. Find
    who stores the string / bool / array (FighterFlight mode lists?) and decide int|string|null, or retype the odd writers.
34. `ShipSystem::$boostEfficiency`, 39 - a non-literal default (a constant expression); type by hand.
35. `ShipSystem::$output`, 20 - kinds null,int,numstr,float,string,array (6). A numstr / string writer is the outlier.
36. `ShipSystem::$amount` (11) and the `EWEntry` / `PowerManagementEntry` `$amount` (13) - source/server/model/weapons/ammo.php:70,
    BuyingGamePhase.php:808, Manager.php:1136, ElintModules.php:273, missile.php:554: unknown receivers with locals from DB rows.
    SITE_HINTS with the receiver class (EWEntry) and int.
37. `ShipSystem::$overloadturns` / `$overloadshots`, 9 + 9 - source/server/model/weapons/customTrek.php:3436-3437, 4920-4921,
    supportWeapons.php:822-823: copied from `$loading` (a WeaponLoading); SITE_HINTS like the batch-23 loadingtime ones.
38. `ShipSystem::$outputDisplay`, 6 - 6 kinds (string, int, float, numstr, bool, null): display-only; `string|int|float|bool|null` by hand.
39. `BaseShip::$accelcost` / `$turncost` / `$rollcost` / `$pivotcost` (4+2+2+2) - source/server/model/ships/Officers.php:2772-2775:
    unknown receiver with an untyped call; one SITE_HINTS block.
40. `$team` on AIView / PlayerSlot / BaseShip (4) - source/server/ai/AIBenchmark.php:92, lib/EffectsTestScenario.php:333,
    HangarOps.php:5270, 7220, baseSystems.php:9954: unknown receivers; SITE_HINTS (int).
