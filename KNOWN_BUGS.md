# Known bugs found during the strict-types conversion

Bugs in the original server code, found by the tests, the smoke games and the typing work. None is fixed by the
conversion, which keeps behaviour identical. Each line says where it is and how it shows. Details are in
STRICT_TYPES_FINDINGS.md under the batch named. Later batches add to this list. When one gets fixed, delete its line.

## Gameplay (players could notice)
- **InterceptorMkI and FlakArray2** `getDefensiveHitChangeMod`: `$output -= $this->outputMod`, where every shield does
  `+=` (outputMod is negative). An "output reduced" critical raises their defence bonus. (batch 28)
- **GravitonPulsar** `getPulses` returns null (no pulses) above boost level 2; **PulseAccelerator** the same above 3
  turns loaded. The switches have no default. (batch 28)
- **PsionicConcentrator** split modes 4/5 ("4Split"/"2Split") and **MedGuidedMissileS** mode 3 (Electromagnetic):
  `getDamage` has no case for them, so they deal no damage. (batch 27)
- **NexusLightChargeCannon** `getSystemArmourBase` (customNexus.php:7894) returns the undefined `$armor` when the
  target is EM-resistant. It stalled a smoke game. (batch 23)
- **GrapplingClaw, LightMolecularDisruptor, TrekFighterDisabler, TrekMediumDisabler** throw when fired at a fighter
  flight. (firing suite)
- **Nexus BrixadiiGunSat, DalithornMicrosat and DalithornMicrosat (Refit)**: the craft's RammingAttack is added after
  `addSystem($fighter)`, which numbers the systems, so it gets no id, and `RammingAttack::stripForJson` throws. Fix:
  move the line up, as Shuttle.php does, then re-record the snapshots. (wire batch)
- **TrekShieldProjection::criticalPhaseEffects** uses `$toReplenish`, which is set only when a projector is active, so
  it can be undefined. (batch 29)
- **ShuttleIpsha** is missing from `HangarOps::$factionShuttleMap`. (classes suite)

- **NexusChargedPlasmaGun::getBoostLevel** (customNexus.php:6557) always returns 0: the `+= $i->amount` sum is commented
  out, yet the gun is boostable (maxBoostLevel 1). A boost buys no extra dice and no cooldown. (batch 32)
- **ShipSystem::checkShipCaptured** (ShipSystem.php:1106) counts every CaptureShip / CaptureShipElite critical on the
  C&C as an attacker aboard, also the ones doCaptureMission has just ended (turnend this turn). When the last defenders
  and the last attackers fall in the same round, the ship is captured anyway (scenarios suite: marines
  capture-two-parties seed 3, "2 defenders eliminated 2 attacker(s)" then "Attacking Marines overcome defenders").
- **GravityNet::beforeDamage** (gravitic.php:1120) picks the "primary" net per target while the Pre-Firing shots are
  still being rolled, so it only sees the nets that have hit so far: when two nets hit one target, each moves it in turn
  (two "prefire" movement orders), not only the largest move or the Priority one, against the "only ONE Gravity Net may
  affect a ship per turn" rule (scenarios suite: gravity gravnet-two-nets seed 1). (scenarios batch 3)
- **ShipSystem::doRescueMission** (ShipSystem.php:1179): on a captured ship the party "automatically completes" its
  rescue but its RescueMission critical is never ended, so the same line comes back every turn. It also runs for a
  party checkShipCaptured has just sent back to its pod this phase (criticalPhaseEffects does not look at turnend).
  (scenarios: rescue-captured, capture-no-defenders)
- **ShipSystem::doWreakHavocMission** roll 1 (ShipSystem.php:823) caps the damage with `$this->getRemainingHealth()`,
  the C&C's health, not the hit system's; the log line can then name more damage than applyMarineDamage deals. (scenarios)
- **HangarOps whole-flight dock has no team check**: processWholeFlightDocks (HangarOps.php:6137) -> buildDockBays
  (6194) -> canApproachCarrier (5504) / canShipReceive (5404) never compare the flight's team with the carrier's, so a
  dock order naming an ENEMY flight in the carrier's hex docks it (scenario hangar/dock-enemy-carrier). The bay-ship
  dock checks it (canBayShipDock, HangarOps.php:2087 "not a friendly carrier"). The client only offers own flights;
  the server trusts the note. (scenarios batch 5)

## Server robustness
- **Manager.php** `catch(Exception)` missed PHP Errors (TypeError etc.), skipping the rollback and the player-lock
  release, so the player's later submits failed with "Failed to get player lock". FIXED in batch 19 for the 9
  catches that guard a transaction or lock (now `\Throwable`).
- **Manager.php:2635** `array_diff(-1, [...])` fails when the posted activeship is an array and the game's is an int.
  (smoke batch 18)
- **AI ShipMover** `rows()` posts `requiredThrust: 0` for OSAT turns, copied from the legacy page; the TS client posts
  `[]`. Fixing it changes the AI tapes. (wire batch)
- **Trek shields' `doProtect`** returns 0 when cloaked, and `ShipSystem::assignDamageReturnOverkill` then reads
  `['dmg']` / `['armor']` from that int. Probably unreachable: a cloaked shield's `doesProtectFromDamage` returns 0,
  so it is never chosen. (batch 29)

- **validateExtendedTurn tripwire** (handlers/movement.php): in one smoke run (game 26, a Makar CPU seat boarding) a ship
  "cancelled an extended turn ('thrusters') with nothing changed since the begin"; a rerun of the same game, typed or
  base tree, did not log it. A CPU-mover / movement-validation quirk that depends on the dice, not on types. (batch 32)

## Logic that does nothing
- **JumpEngine::destroyGateOnReactorLoss** (baseSystems.php:7496) never gets past its "already gone" guard: Criticals'
  pass 2 runs the gate's Reactor (added first, JumpgateCapital.php:71) before its JumpEngine (line 83), and
  Reactor::destroyShipOnDestruction (baseSystems.php:1414) has already immolated the gate with an ordinary 'Reactor'
  order and damage. The gate dies either way, but never through the intended 'JumpFailure' entry (" loses its reactor
  entirely - the jump gate collapses"), which HangarOps reads as "everything aboard dies with it" (scenarios suite:
  exit gate-reactor-lost*). (scenarios batch 4)
- **CubeCoordinate::round()** always returns `$this` unrounded (`$this->x % 1 === 0` is always true), so the rounding
  is dead code. **CubeCoordinate::scale()** builds from x three times; it has no callers. (batch 1)
- **Unused constructor params**: `AdvParticleBlastGun::__construct` `$startArc2, $endArc2` (particle.php:2885) and
  `Enveloper::__construct` `$aftFacing` (customNexus.php:9648) are never read; `MultiBombRack` (missile.php:986),
  `MultiDefenseLauncher` (customNexus.php:9749) and `Enveloper` are built by no ship file, and the only
  `new BSGHypergun(340, 20, 0, 4)` (ColonialMamba.php:46) is commented out and passes one argument too many. (batch 31)
- **SystemData::addDataForSystem()** looks up a string key that is never written, so every call creates a new entry;
  the else branch is dead. (batch 1)
- **ShipClasses::getSystemProtectingFromDamage()** returns a ShipSystem or null, or a number from `array_sum` on some
  paths. (batch 1)
- **ShipClasses::isDisabled()** returns 1 / -1 where a bool is meant. (batch 1)
- **86 `getDamage` switches** fell off the end for unhandled modes (an implicit null, read as no damage); now an
  explicit `return null;`, same value. The gameplay items above are the ones seen in play. (batch 27)

- **HangarOps::boxesPerCraftForClass** (HangarOps.php:2697) is called with a null class name (HangarOps.php:6299); its
  `!is_string` guard returns 1 box. **KirishiacOrbital::getOrbitalWeapon** (baseSystems.php:11726) returns null when
  no weapon is paired: callers must check. Both are handled or harmless today; seen in fresh evidence. (batch 30)

## Misnamed or leftover files
- sabreFtr.php declares ValkyrieFtr, lacannaReev.php declares LacannaReeva. (batch 9)
