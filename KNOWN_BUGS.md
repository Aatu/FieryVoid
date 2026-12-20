# Known bugs found during the strict-types conversion

Bugs in the original server code, found by the tests, the smoke games and the typing work. None is fixed by the
conversion, which keeps behaviour identical. Each line says where it is and how it shows. Details are in
STRICT_TYPES_FINDINGS.md under the batch named. Later batches add to this list. When one gets fixed, delete its line.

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

## Database
- **Emoji (4-byte UTF-8) in names and messages fail the write.** The text columns are utf8mb3 (chat.message,
  tac_game.name / description, tac_playeringame.name, tac_saved_list.name, tac_saved_ship.name, tac_ship.name;
  only ship_variant.name is utf8mb4). A saved fleet with "🚀" in a unit's name stops with "A database error occurred"
  (MariaDB 1366, Incorrect string value) and nothing is saved. Fix: convert those columns to utf8mb4 (a migration on
  the live DB, melkorium's call), or strip 4-byte characters before writing. The endpoint suite's saved-fleet test
  uses a 3-byte character (✈) until then. (saved-fleet tests, 2026-12-20)
