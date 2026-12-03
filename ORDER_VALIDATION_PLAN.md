# Server Order Validation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> ⛔ **FV house rules override the skill:** NEVER `git commit` (the user reviews and commits by hand), never
> `git add -A`, never commit the two `*.legacy.bundle.js` files. Every "Commit" step is **"stop and report"**.
> **Scope discipline:** one stage per request; ask before starting the next.

⚠️ **PUBLIC REPO.** `Aatu/FieryVoid` is public and Stage 1 describes a live cheat (switching an opponent's weapons
off). Deploy Stage 1 to `fieryvoid.eu/game/` before this file or the change is pushed to GitHub.

**Goal:** A submission can only change the submitting player's own units, only through entries that belong to those
units, and - stage by stage, each proven against the legal-order corpora before deploy - only in ways the page itself
would allow.

**Architecture:** Three layers, cheapest and surest first. (A) **Ownership**: every POSTed unit is re-bound to its
owner in the authoritative gamedata before any `Phase::process` sees it, so the existing `$ship->userid !=
$gameData->forPlayer` guards stop trusting the POST. (B) **Identity**: every EW / power / fire entry must name the
unit (and system) it was posted under. (C) **Legality**: per-order rule checks, each behind a static
`$enforce…` switch that defaults to ENFORCED (D4); false turns a check into LOG-ONLY as a fallback.

**Tech Stack:** PHP 8.4 server; node oracles in `tests/ai/` that run the real client JS.

**Spec:** the 2026-12-03 audit (memory `project_sql_injection_fix_2026_11`, "2026-12-03 follow-up audit") and the
user's request: *"revisit server validation for data received from clients to close any remaining cheating gaps ...
should we add the same kind of validation for EW, power and fireOrders? Does the recent AI server deciders help?"*

## Status

| stage | what | switch | status |
|---|---|---|---|
| 1 | ownership: rebind POSTed units to their real owner | none - enforced | ✅ committed 7bbba86a7 |
| 2 | identity: entries must name their own unit / system | `OrderGuard::$enforceIdentity` | ✅ committed ced8a6a4f |
| 3 | EW legality (budget, ELINT types, DIST, duplicates) | `EW::$enforceEwValidation` | ✅ committed 8c8b55205 |
| 4 | power legality (boost / offline / overload rights, reactor balance) | `OrderGuard::$enforcePower` | 🔨 built 2026-12-03 ENFORCED (D4), uncommitted |
| 5 | fire legality - the EXACT checks (loaded, online, mode, shot count) | `Firing::$enforceFireLegality` | 📋 planned |
| 6 | fire arc and range | log only, no switch | 📋 planned |
| 7 | movement: recompute `requiredThrust` instead of trusting it | (after the audit) | 🔍 investigate |
| 8 | Buying phase: fleet cost and unit enhancements | none - enforced (D3) | 📋 D3 ruled; tasks to write |

## What the server checks today (2026-12-03)

- **Ownership:** each phase skips units with `$ship->userid != $gameData->forPlayer` - DeploymentGamePhase.php:82,
  InitialOrdersGamePhase.php:214/295/412/558, PreFiringGamePhase.php:48, FireGamePhase.php:170 - but `userid` is the
  POST's own claim (`ShipPayload.php:117`, never overwritten). Movement is safe (it matches the server's active-ship
  list); Buying is safe (`hasAlreadySubmitted` refuses a slot the player does not hold).
- **Identity:** `submitEW` writes each row's own `shipid`; `submitPower` each row's `shipid`/`systemid`; fire orders
  their `shooterid`. A POST can therefore write power type 1 (OFFLINE - `ShipSystem::isOfflineOnTurn`) onto an
  opponent's weapons or shields, EW for any unit, and orders for an opponent's guns. Found by reading the code; not
  played out in a game.
- **EW:** `EW::validateEW` returns true (budget check disabled 2019 - "enhancements not taken into account" - and the
  DIST check 2024 for Constrained ELINT). Only `clampFlightEw`, `stripDockingRiderEw` and the nebula wipe run.
- **Power:** nothing.
- **Fire:** `Firing::validateFireOrders` checks only that the weapon id names a Weapon on the shooter (plus meteor
  defence, vortex, homing re-attack, uncontrolled flights, nebula EM). Manual intercepts are fully checked
  (`validateManualIntercept`, firing.php:1239) - the model for Stage 5.
- **Movement:** thrust PAYMENT is enforced, against the `requiredThrust` the client itself states (movement.php:1447).

## What the AI work gives this plan - and what it does not

The deciders GENERATE legal orders; they do not judge one handed to them. What carries over:
- **Exact mirrors, usable for enforcement:** `EWDecider::points($ship, $turn)` (EWDecider.php:1263 - the page's EW
  budget; ⚠️ not `EW::getScannerOutput`, which differs for disabled bases/OSATs) and `PowerDecider::balance($ship,
  $turn)` with `PowerDecider::understands($ship, $turn, true)` as its "do I model this ship" gate (PowerDecider.php:1050,
  1074; not modelled: bases, Power Capacitors, overloads, jump-engine draws, officers' reactor bonuses).
  `AIView::loaded()` (AIView.php:556) is the page's `isLoaded`.
- **⚠️ Conservative predicates - NEVER for enforcement:** `AIView::inRange` "takes the worse case, which can only cost
  the bot a shot" (AIView.php:1470) and the whole port is "deliberately NARROWER than the page" (principle P4). A
  validator needs the opposite bias: never refuse a legal order. Use them for LOG-ONLY signals at most (Stage 6).
- **Legal-order corpora:** `tests/ai/ordersHarness.php` (EW + power plans) and `tests/ai/fireHarness.php` (fire plans)
  write orders that `ordersOracle.js` / `fireOracle.js` prove the real page accepts. Every check below must pass every
  order in them - that is the no-false-positive test.
- **Coverage stops at what the AI models** (READY_FACTIONS). Outside it, a check allows and logs `unmodelled`.
- **Never call hit pricing:** `Weapon::calculateHitBase` can spend an Expert Gunner's bonus (a DB write) and fills
  `$alreadyShifted`.

## Global Constraints

- Every rule reads the AUTHORITATIVE unit `$gd->getShipById((int)$id)`: POST-side ships have no enhancements and no
  notes (`arch_post_side_ship_reconstruction`). Always cast the id - `getShipById` compares with `===`
  (`arch_spawned_ship_string_id_trap`).
- Legal play is never refused: a check that cannot model a unit allows it and logs `unmodelled`.
- Log line, via `error_log` like the thrust validator: `OrderAudit[<check>][LOG-ONLY|ENFORCED]: game <g> turn <t>
  phase <p> player <u> unit <id>: <reason>`.
- Each switch is `public static bool`, default **true** (D4): the no-false-positive proof comes BEFORE deploy (the
  stage's harness, the legal-order corpora, self-play, `fvbuild -Check`), not from a live log-only cycle. Setting it
  false makes the check LOG-ONLY - the fallback if honest play trips it live. No switch at all: Stage 1 (ownership),
  Stage 8 (fleet cost, D3). Stage 6 (arc/range) stays log-only by design - it has no exact predicate yet.
- Buying-phase ownership and Movement-phase ownership are already server-side: Stage 1 leaves both phases alone.

## Decisions (ruled by the user 2026-12-03)

- **D1 - an ENFORCED EW or power failure refuses the whole submission** with a message naming the unit and the rule.
  The honest page cannot produce one, and a refused POST shows the player why. Mechanism: throw a plain `Exception`
  inside `Manager::submitForPlayer`'s transaction - it rolls back, and `Debug::clientMessage` passes a plain
  Exception's text to the player unchanged. (Rejected: silently stripping the unit's rows for the turn.)
- **D2 - an enforced illegal fire order is detached and the submission carries on** (the existing `rejected` +
  `detachFireOrder` convention).
- **D3 - Buying phase: build a server fleet-cost check, ENFORCED from the start (no log-only period)**, refusing the
  submission with a message as D1. Prices are the server's own, negative-value enhancements included (the reason
  Marcin commented the old check out, BuyingGamePhase.php:824); unit-level enhancements are re-priced and
  limit-checked against what `Enhancements::setEnhancementOptions` offers (today only system refits are,
  `Enhancements::sanitiseSystemEnhancements`); cap = slot points. Because it skips log-only, the no-false-positive
  proof must come BEFORE deploy instead of from a live cycle: every fleet already bought in the local DB and in the
  live DB export (`C:\FV_env\db_backups\liveDbTablesForAI\`) must price within its slot's points under the new check,
  and any that do not are explained before the stage ships. The check runs before the first DB write of the
  submission (or relies on the transaction rollback - verify which when the stage is built).
- **D4 (2026-12-03, after Stage 2 was built) - validators are ENFORCED by default.** *"having the options to switch to
  log only is fine, but I'd prefer them to be enforced as the default since we're doing substantial testing here before
  deployment."* Each stage's switch ships `true`; its "Step 5" is no longer a log-only deploy and a later flip, but
  the pre-deploy proof (harness, legal-order corpora, self-play, `fvbuild -Check`) and then stop and report.

## Review Focus

1. **Jump-gate engine orders** posted under a unit the player does not own (InitialOrdersGamePhase.php:412) must still
   be written - Stage 1 test `gateOrdersSurvive`.
2. **Bot submissions** (`Manager::submitShipsForPlayer`, units owned by the bot id) and CPU-slot fleets - Stage 1 end-
   to-end: `selfPlayHarness` with 0 refused submissions and 0 `OrderAudit` lines.
3. **Flights:** fire orders and power live on fighter sub-systems (`systems[i].systems[j]` in ShipPayload) - Stage 2
   test `flightEntriesPinned`.
4. **Split-shot weapons** legitimately post several orders per weapon (`AIView::splitsIn`, Twin Array 'Split') -
   Stage 5 test `splitWeaponNotRejected`.
5. **A unit spawned this request with a string id** - Stage 1 test `stringIdBinds`.

## Tests

`tests/` is git-ignored, like every FV harness. New: `tests/security/orderGuardHarness.php` - DB-free, hand-built
boards using the `unit()` / `slot()` / `row()` helpers of `tests/ai/ordersHarness.php:90-141`; runs in the
`fv-phpcheck:8.4` image with the repo mounted read-only (`howto_test_other_php_versions`); prints `PASS`/`FAIL` lines
and exits non-zero on any FAIL. End-to-end checks need the local stack (ask the user to start it) and a game the user
creates, per FV habit: the user gives the gameid.

---

### Stage 1: Ownership (enforced at once)

**Files:**
- Create: `source/server/controller/OrderGuard.php` (then `scripts/fvbuild.ps1 -Autoload`)
- Modify: `source/server/controller/Manager.php:2535` (`submitForPlayer`, right after `$phase = $gdS->getPhase();`)
- Test: `tests/security/orderGuardHarness.php`

**Interfaces:**
- Produces: `OrderGuard::bindOwners(TacGamedata $gd, array $ships, int $userid): array` - same keys back (`$userid` = the submitting player; Stage 2 uses it). For each POST-side ship:
  the real unit found → `$ship->userid = (int)$real->userid` (log once when the claim differed); not found →
  `$ship->userid = -1` (every guard then skips it) and log `unknown unit`.
- Call site: `if (!($phase instanceof BuyingGamePhase) && !($phase instanceof MovementGamePhase)) $ships =
  OrderGuard::bindOwners($gdS, $ships, (int)$userid);`

- [ ] **Step 1:** `grep -n "\$ship->team\|\$ship->slot" source/server/Phase/{Deployment,InitialOrders,PreFiring,Fire}GamePhase.php`
  - if any phase reads a POST-side `team`/`slot` for a decision, bind it in `bindOwners` too and add a test line.
- [ ] **Step 2: Failing tests** (board: player 1 owns unit 11, player 2 owns unit 21): `claimFlipped` - POST unit 21
  with userid 1 → 2; `ownKept` - unit 11 with userid 1 → 1; `unknownNeutralised` - unit 99 → -1; `stringIdBinds` -
  POST id `"11"` (as a spawn path may carry it) binds to 11; `gateOrdersSurvive` - a jump gate owned by player 2
  carrying player 1's vortex order still reaches the gate path at InitialOrdersGamePhase.php:412 (its guard keys on
  `userid != forPlayer`, which stays true).
- [ ] **Step 3:** Run - expected FAIL (class not found).
- [ ] **Step 4:** Implement `bindOwners` and the call site.
- [ ] **Step 5:** Run - expected PASS. `php -l` both files.
- [ ] **Step 6: End-to-end (local stack):** `php tests/ai/selfPlayHarness.php --games=3 --map=24x16` → PASS, and
  `grep OrderAudit` on the php container's error log → nothing. Then the hostile case on a user-made 2-player game
  in Initial Orders (gameid from the user): `tests/security/orderGuardE2E.php --game=G --as=<playerA>` posts, through
  `Manager::submitTacGamedata`, playerA's real units plus playerB's unit `{id: B, userid: A, systems: {<weapon>:
  {power: [{shipid: B, systemid: <weapon>, type: 1, turn: T, amount: 0}]}}}` - expected: no `tac_power` row for unit B
  this turn. The user deletes the game afterwards.
- [ ] **Step 7:** `scripts/fvbuild.ps1 -Check` (replay corpus unchanged). Stop and report.

### Stage 2: Entry identity (enforced, D4)

**Files:**
- Modify: `source/server/controller/OrderGuard.php` - add `pinEntries` and `public static $enforceIdentity = true;`
- Modify: `OrderGuard::bindOwners` calls `pinEntries` for every unit it bound to `$userid`.
- Test: `tests/security/orderGuardHarness.php`

**Interfaces:**
- Produces: `OrderGuard::pinEntries(TacGamedata $gd, BaseShip $postShip, int $turn): array` - the reasons (strings)
  for every offending entry; when `$enforceIdentity` is true it also removes them. Offending =
  EW entry: `shipid` ≠ unit id, `turn` ≠ `$turn`, or `targetid` neither -1 nor a unit in `$gd`;
  power entry: `shipid` ≠ unit id, or `systemid` ≠ the id of the (sub)system it was posted under, or that system not
  on the real unit; fire order: `shooterid` ≠ unit id (enforced removal = set `rejected` and detach, D2).

- [ ] **Step 1: Failing tests:** `ewForeignShipid`, `ewUnknownTarget`, `powerForeignShipid`, `powerWrongSystem`,
  `fireForeignShooter` each report one reason; `flightEntriesPinned` - a flight's fighter-weapon order and a fighter
  system's boost row report none; `legalCorpusClean` - every EW/power entry `ordersHarness.php --out` writes and every
  fire order `fireHarness.php --out` writes reports none.
- [ ] **Step 2:** Run - FAIL. **Step 3:** implement. **Step 4:** run - PASS.
- [x] **Step 5 (D4):** pre-deploy proof - legal-order corpora, self-play with 0 `OrderAudit` lines, `fvbuild -Check`.
  Stop and report.

### Stage 3: EW legality

**Files:**
- Modify: `source/server/handlers/EW.php:5` - `validateEW($ship, $gamedata)` (already called with the RELOADED
  authoritative gamedata at InitialOrdersGamePhase.php:318, before `submitEW`); add `public static $enforceEwValidation = true;`
- Test: `tests/security/orderGuardHarness.php`

**Interfaces:**
- Produces: `EW::ewProblems(BaseShip $real, array $entries, int $turn): array` (reasons); `validateEW` logs them and,
  when enforcing, refuses the submission with a message naming the unit and the rule (D1). Rules, on this turn's rows of a ship (not a flight - `clampFlightEw` owns those):
  sum of `amount` ≤ `EWDecider::points($real, $turn)`; SOEW / SDEW / BDEW / DIST only when `$real->isElint()`; DIST
  amount a multiple of 3; at most one row per (type, targetid). Unmodelled (allow + log): `hasSpecialAbility('ConstrainedEW')`
  (Mindriders - why the 2024 check went), `getElintModules()` non-empty (Kirishiac), `hasSpecialAbility('LCVSensors')`,
  a Jealous ELINT (`isJealousElint`). Not unmodelled: a unit with an EW Detector allowance (`EW::getDetectorAllowance`,
  EW.php:555) may hold points back for `EW::submitLateEw`, which the "≤ budget" rule already allows; the late rows
  are written by `submitLateEw` under its own budget and are out of this check.

- [x] **Step 1: Failing tests:** `ewWithinBudget` none; `ewOverBudget` one ("over budget n of m"); `soewOnNonElint`;
  `distNotMultipleOf3`; `ewDuplicateRow`; `mindriderUnmodelled` none + an `unmodelled` log; `legalCorpusClean` over
  `ordersHarness.php` plans at `--level=normal` and `--level=hard` (Hard writes the ELINT rows).
- [x] **Step 2-4:** FAIL → implement → PASS.
- [x] **Step 5 (D4):** switch ships true; pre-deploy proof (corpora, self-play 0 `OrderAudit`, `fvbuild -Check`). Stop and report.

**As built (2026-12-03), where it differs from the above** - read the code page (ew.js) rather than the plan:
ConstrainedEW and LCVSensors are MODELLED (ConstrainedEW only changes the DIST step to 4; LCV sensors keep the
budget), so `mindriderUnmodelled` became `mindriderDistStep4Allowed`/`mindriderDistStep3` and the unmodelled test is a
Jealous ELINT (`jealousUnmodelled`); the ELINT-only set is six types (+ JAM, Detect Stealth - the page gates both on
isElint); a "no negative amount" rule was added (a negative row would buy budget for the others). Human-data proof
beyond the corpora: every live tac_ew row (row rules) and every local one (all rules) - 0 genuine findings; a
historical load needs three corrections to read a past turn as live Initial Orders did (turn-T damage/crits incl.
outputMod, `TacGamedata::$currentTurn` for scanner boosts, `$gamedata->turn` for the Hyach Sensor Specialist).

### Stage 4: Power legality

**Files:**
- Modify: `source/server/controller/OrderGuard.php` - `auditPower` and `public static $enforcePower = true;`
- Modify: `source/server/Phase/InitialOrdersGamePhase.php` - rights check before its two `submitPower` calls (lines 235, 276),
  balance check after the `$gd` reload (line 291); `DeploymentGamePhase.php:104` and `PreFiringGamePhase.php:104` -
  rights check before their `submitPower`.

**Interfaces:**
- Produces: `OrderGuard::powerRights(BaseShip $real, array $rows): array` (reasons) - type 2 (boost) only on a
  system with `$boostable`, and no more rows per system than `$maxBoostLevel` when it is not null; type 1 (offline)
  only where `$canOffLine`; type 3 (overload) only on a Weapon with `$overloadable`.
  `OrderGuard::powerBalance(BaseShip $real, int $turn): ?string` - null when `PowerDecider::balance($real, $turn) >= 0`
  or when `!PowerDecider::understands($real, $turn, true)` (then log `unmodelled`); else "reactor deficit n".

- [ ] **Step 1: Failing tests:** `boostOnUnboostable`, `boostOverMax`, `offlineOnUndeactivatable`, `overloadOnPlainWeapon`
  each one reason; `deficitReported`; `baseUnmodelled`; `legalCorpusClean` over `ordersHarness.php` power plans
  (Hard boosts scanners, engines, shield generators, interceptors, Spark Fields).
- [ ] **Step 2-4:** FAIL → implement → PASS.
- [x] **Step 5 (D4):** switch ships true (enforcing refuses the submission with a message, D1); pre-deploy proof
  (corpora, self-play 0 `OrderAudit`, `fvbuild -Check`). Stop and report.

**As built (2026-12-03), where it differs from the above** - the page's code (power.js, SystemInfoButtons) decided:
ONE call site for the rights (InitialOrdersGamePhase before submitPower) - the other four named above sit inside
commented-out "boost in other phases" blocks. Offline: refused only on a `powerLocked` system not held off by a
ForcedOffline critical - NOT "only where canOffLine" (the Off button takes any system that draws power; every Hyperion
weapon has canOffLine false). Boost: the levels are the SUM of row amounts (one row per system), each >= 1; boostable /
maxBoostLevel read as SENT (stripForJson - officers grant boosts there); an Ancient-charging jump engine mirrors the
page constructor (chargeBoostMax). Balance: the page's COMMIT GATE (deficit AND something still switchable), judged by
`OrderGuard::powerUnmodelled` (base, Power Capacitor, power-sharing bay) + the page's own skips, not
`PowerDecider::understands`; page-only credits mirrored (Expert Technician +1; a Plasma Battery's charge from the
PRE-submission load - the commit's own note replaces it before the reload). Evidence: corpora incl. the whole catalogue,
a client-class survey of every boostable system's cap, every live tac_power row (rights) and every local Initial
Orders allocation (all rules) - 0 genuine findings.

### Stage 5: Fire legality - the exact checks

**Files:**
- Modify: `source/server/handlers/firing.php:8` - in `validateFireOrders`, for orders that reach the "valid - leave it
  attached" line (`$weapon instanceof Weapon`, firing.php:129); add `public static $enforceFireLegality = true;`

**Interfaces:**
- Produces: `Firing::fireProblems(TacGamedata $gd, FireOrder $fire, BaseShip $shooter, Weapon $weapon, array $sameWeaponOrders): array`
  - shooter owned by `$gd->forPlayer`; weapon not destroyed, not `isOfflineOnTurn($gd->turn)`, not `stowed`;
  `isset($weapon->firingModes[$fire->firingMode])`; loaded by the page's rule (`loadingtime <= turnsloaded ||
  loadingtime <= overloadturns`, as `AIView::loaded`); one order per weapon this turn unless the mode splits, then
  total `shots` ≤ the mode's maximum. Enforced action: D2.

- [ ] **Step 1: Failing tests:** `unloadedWeapon`, `offlineWeapon`, `destroyedWeapon`, `unknownMode`,
  `duplicateOrder`, `enemyShooter` each one reason; `splitWeaponNotRejected` (Twin Array 'Split', its legal order
  count); `legalCorpusClean` over `fireHarness.php --rounds=4` plans.
- [ ] **Step 2-4:** FAIL → implement → PASS.
- [ ] **Step 5 (D4):** switch ships true; pre-deploy proof (corpora, self-play 0 `OrderAudit`, `fvbuild -Check`). Stop and report.

### Stage 6: Fire arc and range (log only)

**Files:** Modify `source/server/handlers/firing.php` - after Stage 5's checks, log (never reject) when the target's
relative bearing is outside every arc (`mathlib::isInAnyArc` with the weapon's split arcs, as the intercept check at
firing.php:1558) or the distance exceeds the weapon's raw range in that mode (range 0 = unlimited).

- [ ] **Step 1:** Test `legalCorpusClean` over `fireHarness.php` plans - expected: no log line. Record any lines a live
  week produces; a check graduates to Stage 5 only once it has an EXACT, permissive predicate (edge-of-section shots
  are known to differ by up to 15 between server and page - `AIView::onEdge`). Stop and report.

### Stage 7: Movement - required thrust (investigate first)

`Movement::validateThrustPayment` checks thrust was paid against the row's own `requiredThrust`; a POST claiming a turn
costs nothing passes. `ShipMover` (a mirror of movement.js, oracle-proven) knows the real cost but its `turnCost()` /
`speedChangeCost()` are private instance methods (ShipMover.php:1592, 1452).

- [ ] **Step 1:** `tests/security/thrustCostAudit.php`: over the local corpus, the replay method of
  `project_server_thrust_validation` (`getTacGamedata($p, $g, $turn)` per turn), recompute each committed
  manoeuvre's cost with ShipMover and list rows whose stored `requiredThrust` is LOWER. Expected on honest play: none.
- [ ] **Step 2:** Report the count and the seam ShipMover would need; the user decides whether to build
  `Movement::validateRequiredThrust` (log-only beside `validateThrustPayment`). Stop.

### Stage 8: Buying phase - fleet cost (D3 ruled; tasks not yet written)

Enforced server fleet-cost check with a player-facing refusal, negative enhancements priced in, unit-level
enhancements re-priced and limit-checked - see D3. The first task is the existing-fleets no-false-positive sweep; write
the full task list when this stage is reached.
