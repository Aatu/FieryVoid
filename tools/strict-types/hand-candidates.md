# Hand-typing candidates (after batch 26, 2026-12-18; batch 27 did 1, 2, 17, 18, 20-22, batch 28 did 3-7, 9, 25, 26, 32, batch 29 did 14, 24, 28-31, batch 30 did 11 (params), 15, 19, batch 31 did 23 (already typed) - marked DONE)

## Next (after batch 31): start here
Batch 31 typed the parentless constructors by hand (DBManager, ChatMessage, AIView, the rules), the `$nrOfShots`
constructors, `changeFiringMode` (int|string|null), and made customEscalation.php strict (its json_encode fix, then
ctor-forward 15). Counts in STRICT_TYPES_FINDINGS.md batch 31. Item 23 (fireDefensively) was already typed.
- A. Still open: the return pass-through tool and the property tool (no time in batch 31). apply's static return
  inference (batch 23) already covers never-ran methods whose returns are typed calls: first measure which of the 587
  untyped returns HAVE evidence and why retPlan leaves them, then write the tool for the largest reason.
- B. Constructors left (ctor-why): PlayerSlot `$surrendered`, MovementOrder `$heading` / `$facing`, FireOrder
  `$firingmode`, Ballistic `$facing` (wide kinds: read the new sites); cricialClasses `$forInfo` / `$turnend`; the 27
  in coercive files (the `_old` / misnamed ship files). The dead ones (MultiBombRack, MultiDefenseLauncher, Enveloper,
  AdvParticleBlastGun's unused arcs: KNOWN_BUGS) only by a guess: leave.
- C. The five private untyped `getBoostLevel($turn)` (customs.php:3431 HvyGraviticBolt, customNexus.php:1651, 6833,
  6994, 8407): callers pass int|float|null turns, some through an untyped `getCurDamage($turn)`; type the pair per
  class. Then `getDamageMod` #0, `createLoiteringMine`, `checkStealthNextPhase`, `removePowerEntriesForTurn`, the
  DBManager / Manager handler pairs (`saveOrders`, `submitChatMessage`, `changePassword`, ...).
- D. The never-ran handlers (`checkForCollisions`, `getTempBearing`, `getOverkillSystem`, `createGame`).
- E. Properties (648): items 33-37 below. `$firingMode`: batch 31 found string writers (declared defaults 'AoE',
  'Intercept', 'Ballistic', 'Defensive' in plasma.php, defensive.php, customNexus.php) and --check's static rule sees
  int/null/string; find the bool / array writers, then `int|string|null` by hand.
- The 46 touch-veto params (apply's skip reason "touch test passed another kind"): not reached in batch 31. Check each
  veto is a made-up argument, type them, accept the made-up case in accepted.json with a reason.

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
10. `getBoostLevel` return, U 5 / NR 5 - source/server/model/weapons/customSW.php:76 (SWRayShield). Counts boosts: int.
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
33. `ShipSystem::$firingMode`, 128 declarations - kinds int,null,string,bool,array: 5 kinds, over the union limit. Find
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
