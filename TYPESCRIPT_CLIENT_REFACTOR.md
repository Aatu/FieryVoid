# TypeScript Client: Refactor Later

The port copies legacy behaviour exactly, bugs included, so the comparison tests stay meaningful. Anything that looks wrong goes here instead of being fixed in passing. Fix these AFTER the switch-over, or in BOTH clients at once (the comparison tests would otherwise fail), and add a test that pins the new behaviour.

**Likely bugs**
- `BallisticSprite` image badge: `HexagonTexture.renderHexGrid(..., ctx)` passes a canvas context as the 5th argument, which is the `repeat` flag. So the redraw goes into a throwaway canvas, and the badge background is never redrawn after the image loads. (Found by the type checker.)
- `Explosion`'s `getCoreColor()` calls `THREE.Color.setRGB(255, 255, 255)`. `setRGB` takes 0–1, so this is a 255× over-bright "white". Probably meant `(1, 1, 1)`, but the look players know comes from the current value, so change it deliberately.
- Random explosion types: `["gas", "pillar"][Math.round(Math.random() * 2)]` (BoltEffect, MissileEffect, TorpedoEffect, BlinkEffect, ShipExplosion) can pick index 2, which is `undefined`, so `Explosion` falls back to `'gas'`. The result is ~75% gas / 25% pillar rather than 50/50. `LaserEffect` uses `Math.round(Math.random())` (50/50). Decide which is intended.
- `Explosion.createPillars()` passes `{ angle, activationTime }` to `createShootOff()`, which ignores `args.activationTime` and rolls its own.
- `SimultaneousMovementRule.getShipCategoryIndex()`: when no category matches, `index` stays `null` and it returns `categories.length - null` = `categories.length`.
- `BaseParticle.setFadeIn/setFadeOut`: the intended default `speed = 1000` never applies (`!(typeof speed) === "undefined"` is always false).
- `ParticleEmitter`/`StarParticleEmitter` `getShaders()`: the shader-source cache never works (an inner `var` shadows it), so the DOM is read on every emitter construction.
- `StarParticleEmitter.render()` (zoom 1) builds a new `OrthographicCamera` every time, assigns a non-existent `camera.setPosition`, and computes a `customMatrix` local that is never used.
- `HexTargetedWeaponFireAnimation`: the guard for fire orders "that store null for x/y (e.g. CaptorMine)" runs AFTER `new hexagon.Offset(x, y)`, which throws for `x === null` (`typeof null === 'object'`, then `null.q`). So the guard only helps when x/y are missing, and a real null crashes the replay. (Found by the comparison test; both clients throw the same TypeError, and the test pins it.)
- `HexTargetedWeaponFireAnimation` cycles `weapon.changeFiringMode()` until the fired mode is current. That mutates the weapon during a replay and loops forever if the mode never matches. Its no-projectile colour `new THREE.Color((0 / 255, 0 / 255, 0 / 255))` is a comma expression, so it is `Color(0)`.
- `AllWeaponFireAgainstShipAnimation`: `weapon.specialPosNoLauncher && weapon.fireOrders.targetid != -1` reads `targetid` off the fire-order ARRAY (always `undefined`, so always true); probably meant `fireOrders[0].targetid`. It also mutates the weapons it animates (`animationExplosionScale`/`noProjectile` from their per-mode arrays), computes an unused `animationColor`, and repeats the `Color((0 / 255, 0 / 255, 0 / 255))` comma expression.
- `AllWeaponFireAgainstShipAnimation`'s `getShotTargetVariance` re-seeds the shared random stream with the fire's id on every call, so every shot of one fire gets the same base offset (only the per-shot spread differs), and every random draw after it in the same fire (e.g. `divideDamage`) restarts from that seed.
- `CameraPositionAnimation` ignores a passed `endTime` (only "not passed" sets 300, so a passed value leaves 0), and its `render()` never forwards `paused`, so `smoothMove`'s paused check is always false.
- `SystemDestroyedEffect.cleanUp()` resets `destroyedTexts` to `{}` instead of `[]`, so any `add()`/`render()` after a cleanup throws. (The comparison test pins this: both clients throw a TypeError.)
- `ShipJumpPoint` asks `Explosion` for a `"swirl"` type that doesn't exist (falls back to gas), passes an `update` callback nothing calls, and uses the colour string `"cyan"`, which writes NaN into the colour buffer. It also builds 300 swirl Explosions plus 20 bursts per jump point.
- `ShipIconContainer.getHexOffset`: the filter keeping only icons that came from the same previous hex is commented out, so every better-initiative ship in the final hex adds to the stacking offset, wherever it came from. The offset direction still uses this ship's own previous hex.
- `EWIconContainer.onZoomEvent`: zooming out past 0.5 rescales the line widths, but zooming back in only resets `zoomScale` and leaves the widths small until the next gamedata update.
- `EWIconContainer.getColor()` returns `undefined` for an unknown type, and `LineSprite` gets that as its colour.
- `PhaseStrategy.deactivate()` calls `this.shipIconContainer.getArray(icon => {...})`, passing the callback to `getArray` (which takes nothing) instead of to `forEach`, so the side sprites and highlights it means to clear are never touched.
- `mathlib.showLoS()` computes whether the line of sight is blocked (`checkLineOfSightSprite`) and throws the answer away; nothing is drawn from it.
- `ReplayPhaseStrategy` sets `soundTriggered` on `ShipJumpAnimation`s, which have no such field (only `ShipDestroyedAnimation` reads one); `InitialPhaseStrategy` and `FirePhaseStrategy` keep commented-out old `selectShip` versions.
- `ReplayAnimationStrategy`'s helper animations inherit from the browser's built-in Web Animations `Animation`, by load order rather than intent (see the twelfth batch). Whoever refactors it should make them extend the game's Animation, which then lets Animation become a class.
- `AnimationStrategy.removeAnimation()` filters with `animation !== animation`, which is always false, so it removes EVERY animation, then deactivates the one it was given.
- `ReplayAnimationStrategy.animateMovement` builds `group = [ship]` and never adds to it (pods go to `podsToSync`), so the per-member loop, `maxDuration` and the "camera from the host" condition are generality that can't do anything.
- `ShipIcon.getMovementAfter()` indexes with a `for...in` key, a STRING, so `i + 1` concatenates ("2" + 1 = "21"). It returns null, or a move far down the list once there are 21+. (`getMovementBefore`'s `i - 1` happens to coerce correctly.)
- `ShipIcon.getFacing()`/`getHeading()` are getters that WRITE: `getFacing` sets the prow arrow's rotation, and `getHeading` (unused, its comment says so) sets the heading arrow from its argument. `FlightIcon.setOpacity()` is a TODO that only logs to the console.
- `BallisticIconContainer`: `getByTargetIdOrTargetPosition` compares an icon's `position` (a `hexagon.Offset`: q/r) with a game position's `x`/`y`, so the position match never fires and only the target-id match dedupes target hexes. And outside deployment `consumeGamedata` resets every `launchPosition` to `[]`, so `getByLaunchPosition` never matches an icon from an earlier round.
- `BallisticIconContainer.updateBallisticLineIcon()` destroys the line's sprite and then builds a NEW line icon with the same id (pushed alongside), keeps the old icon (marked used) and shows/hides its destroyed sprite. Every update of a ship-targeted line adds another entry.
- `BallisticIconContainer.onZoomEvent()` rescales line widths through `BallisticLineSprite.setLineWidth()`, which is empty, so it does nothing. `consumeGamedata` calls `generateBallisticLines` twice in a row; lines ask `targetIcon.getLastMovement(turn)`, which takes no argument; `updateBallisticIcon` is passed four arguments and takes one.
- `FlightIcon.hideDestroyedFighters()`/`hideFighters()` index `fighterSprites` by `fighter.location`, though the sprites are pushed in fighter order, so they only line up while locations are 0..n-1 in order. `FlightIcon.create()` puts its EW sprite at z -1 and leaves it visible, where `ShipIcon.create()` uses -2 and hides it.
- `DeploymentPhaseStrategy.deselectShip` passes three arguments to `hideDeploymentArea(ship, sprites)`; `showEnemyDeploymentAreas`/`showAlliedDeploymentAreas` compute an unused `slot`; `validateMineDeployment` redeclares `hexPositionInGame`/`offsetPosition` with `var`; `getValidDeploymentCallback` logs "ONLY BOX DEPLOYMENT TYPE…" on every hex test for a non-box slot; `deactivate` keeps a commented-out `location.reload()`.
- `DeploymentDock.lcvRailFreeForDeploy` is defined and never called.
- `MineDeployment`: `_showCountDialog`'s `initialTotal` loop is dead (both branches set `current = 0`); a `selectAll` function is declared inside a `for` loop; the click path calls `fromGameToHex(gamePos, true)` with an argument nothing reads; any tiny click switches mine mode off.
- `AutoDeploy`: Shuffle increments `_shuffleSeed` even while a request is out (the busy check is inside `_request`), skipping a layout; `_maxGroups` leaves out flights of any size; `onButtonClicked` computes `_units()` twice.
- `ReinforcementEntry`: the manifest's typed-speed handler uses `gamedata.getShip(...) || {}`, so an unknown `data-shipid` is clamped as a plain 0-10 value with no osat/base check; `manageReinforcements` opened while its menu is already open stacks a second dialog instead of reusing it.
- `game.php` lists `renderer/animationStrategy/animation/ParticleEmitter.js` twice, so legacy loads its texture twice and defines the class twice. The TS client loads it once.
- `criticals.hasCriticalsIcon` joins its conditions with a bitwise `&`. `hasCritical` returns a count, not a boolean (the `is*Fighter` wrappers wrap it in `Boolean()`); `systems.getArmour` subtracts it from armour.
- `criticals.hasCriticalInAnySystem` throws on a null hole in `ship.systems`; `getSampleCraft` assumes `systems[1]` is the first craft (wrong for a 0-based array).
- The criticals helpers mostly use `gamedata.turn` implicitly, not the turn being viewed (`getFlightCriticals`, `getAllCriticals` by default, `hasCritical`, `getCritical`, `hasCriticals`, `hasCriticalsIcon`, `hasOnlyCritical`).
- `systems.getTotalHangarCapacity` counts catapult and shadow `hangar` bays that the per-hangar shuttle split skips, so shuttles may be left with nowhere to go. `shipHasRestrictedHangar` caches on the ship forever and counts shadow hangars, which `getReservedFighterComposition` skips.
- `systems.isDestroyed` throws when `parentId` names a missing system; `getOutput`/`getOutputNoBoost` log "system missing" and then crash on it anyway.
- `systems.getFlightArmour` ignores its `system` argument, assumes `systems[1]`, and reads front/side/aft from indices 0/2/1.
- `systems.getUnusedSpecialists` compares the placement turn with `!==` (a string turn skips the ship); `getScannerList` checks `isDestroyed` only for fighter subsystems.
- `power.getBoost`/`getBoostOnTurn` add power amounts without converting them, so string amounts concatenate (`"1" + "2"` = `"12"`); with `"output+1"` boost efficiency `countBoostPowerUsed` then loops that many times.
- `power.setOnline` splices `system.power` while iterating it with `for...in`, so the entry after a removed one is skipped (two offline entries on one turn leave one behind). `unsetBoost` never removes an entry with a negative amount.
- `power.checkBoostValid` passes the scanner instead of the reactor to `getReactorPower` (matters on bases). `getAllReactors`' sort comparator never returns 0.
- `power.countTotalEffectiveEW` throws when no scanner is online; `getReactorPower`/`isPowerless` throw on flights; `getHighestSensorsId` throws if a system lacks `isScanner`.
- `movement.doRoll`/`doEmergencyRoll` write `yOffset: lm.xOffset`. `canPivot`'s `right && isPivoting == "left" || !right && isPivoting == "right" && !ship.agile` exempts agile ships only on one side (precedence). `deleteSpeedChange` looks for a matching speed change but always removes the last row.
- `movement.doNormalTurn` sets `requiredThrust = 0` (a number) for OSATs, so every later thrust calculation over that row throws (`.slice is not a function`); it also writes `assignedThrust[0] = undefined`.
- `movement.hasNegativeThrust`/`getShipsNegativeThrust` pass each engine to `getRemainingEngineThrust`, which ignores it. `calculateAssignedThrust` assumes a system's index equals its id; `revertAutoThrust` matches ids with `===` ("Thruster not found" for a string id).
- `movement.isUncontrolled` uses strict `(crit.turn + 1) === gamedata.turn` (a string turn never matches); `getVortexEntryDirection` doesn't normalise the facing; `deploy(ship, null)` stores a null position that later throws.
- `movement.amendContractValue` lowers the defences by `value` even when contraction is clamped at 0, and changes ThoughtShield health without bounds; `doContraction(-1)` removes the turn's FIRST contract row.
- `movement.adjustTurnDelay` reads the undeclared `last` (agile ships throw); its callers are commented out. `calculateTurndelayAtMove` recurses exponentially in the number of speed changes.
- `movement.getChargeState` is a getter that clears `chargePicking`; `isChargeTarget` reads `officers` unguarded, unlike every other officers read.

**Dead or switched-off code**
- `shipManager.isDisabled` on a base: returns false unless the primary C&C has BOTH `ShipDisabledOneTurn` and `ShipDisabled` (`!a || !b`); non-bases need only one. Looks inverted.
- `shipManager.getPrimaryCnC` sorts with a comparator that never returns 0, so tied C&Cs come out in engine order.
- `shipManager.isDestroyed` / `isDestroyedByDamage`: the null checks return `undefined`, not false.
- `shipManager.hasBetterInitive` compares raw initiative values, so strings compare as text (`"100" < "25"`); it also has an unreachable `return 0`. `getIniativeOrder` matches ships with `===` on ids, so a string id against a number misses.
- A `null` entry in `ship.systems` makes `isDisabled`, `isEngineless`, `getPrimaryCnC` and the special-ability lookups throw.
- `webglScene.init` sets `camera.setPosition = new THREE.Vector3(0, 0, 500)`: a plain property, not a call. Probably meant `camera.position.set(0, 0, 500)`; the camera stays at z 0.
- `webglScene.click` runs `console.log(payload)` on every map click.
- `ships.js` divides by `animation.turningspeed` / `animation.movementspeed`, but `window.animation` (`renderer/Animation.js`) is an empty constructor, so both are `undefined` and the result is `NaN`.
- `BallisticIconContainer.js` keeps SUPERSEDED commented-out copies of `generateTerrainHexes` and `generateSplashHexes`; its `hexNumberIcons`/`hexNumbersGenerated` fields are never used; the mode table's 'Defensive Plasma Web'/'Defensive Sand Caster' entries have no text and a duplicated `color` key (`'', '#787800'`); and its two Flare branches for a ship target differ only in the sprite's z.
- `ShipIcon.js` loads `directionOfMovement.png` and `directionOfProw.png` as textures at load time and never uses them (the sprites load the images themselves); every texture there also sets `colorSpace` twice. `getMovements` is commented out, and the `ignore` parameters of `getFirstMovementOnTurn`/`getLastMovementOnTurn` are unused.
- `client/helper.js`: every `<script>` tag for it is commented out (old in-game help).
- `shipManager.getStructuresDestroyedThisTurn` / `getOuterReactorDestroyedThisTurn` (assign the undeclared `system`, so they throw for any ship with systems) and `getShipPositionForDrawing` (reads the missing `hexgrid`): never called. About 700 of the 1,721 lines in `ships.js` are inside block comments, mostly pre-WebGL code (`initShips`, `drawShips`, the click handlers, `getShipPositionInTurn`) plus long explanatory notes.
- `webglScrolling.js` (`window.webglSrcolling`, typo) and `webglZooming.js`: loaded by game.php, used by nothing (webglScene scrolls and zooms itself). Their `scrollTo`/`dispatchZoom` call a `dispatch`/`dispatcher` that is never set.
- `canvasHexGridRenderer.js`: the pre-WebGL grid; nothing constructs it, and it reads a `hexgrid` global that no longer exists. Its `offsetHexgrid`/`fadeHexgrid` are unused. `renderer/Animation.js` is an empty constructor nothing builds.
- `webglHexGridRenderer`: the `debug`/`debug2` helpers (they would throw, assigning to undeclared `x`/`y`) and their `buildHexagonGeomatry`/`getCenteredHexagonPoints`; the `graphics` and `hexSize` fields are unused.
- `PhaseDirector`: `graphics`, `timeline` and `animationStrategy` fields are never used; `activatePhaseStrategy`'s `onDoneCallback` is never passed. `webglScene`: `zoominprogress` is written and never read, `lastPositionClicked` is set once and only read by a commented-out log, and `mouseOver`/`fireEvent` are empty. `ShipWindowManager.closeAll(ship)` ignores its argument.
- `StarField`: `create()`/`render()` start with `return;`, and nothing constructs it. `StarParticle`/`StarParticleEmitter` exist only for it.
- `HexNumberSprite`: constructed nowhere, and its text path calls a commented-out `createTextureWithText` (ReferenceError).
- `graphics.showCanvas`/`hideCanvas`/`drawCone`: reference `canvasid`/`clearCanvas`/`mathlib.getDistance`, which don't exist. Never called.
- `gameOptions.applyShipTooltipOpacity`: its option is commented out.
- Commented-out "old version" copies at the bottom of `BoltEffect.js`, `LaserEffect.js`, `TorpedoEffect.js`, `ShipExplosion.js` (and a "rewriting but leaving original code" block in `damage.js`).
- `BlinkEffect.render()` computes an unused `explosionTime` next to a commented-out sound.
- `CameraPositionAnimation`'s `instantMove`, and `ShipMovementAnimation`'s `drawRoute` debug helper and first `turnCurve` (overwritten on the next line): never used. Commented-out "old version" blocks at the bottom of `ShipDestroyedAnimation.js` and `ShipJumpAnimation.js`, and a commented-out old constructor in `HexTargetedWeaponFireAnimation.js`.
- `systems.getDefaultShuttleCompositionForHangar`: `fairCap`'s Infinity branch and the `slotOnly` check in the row merge never change the result.
- `systems.getSystemListByName` is declared as `function getSystemByName` (duplicate name); `getSystem` reuses `var i` in its inner loop; `groupSystems` declares `var found` twice.
- `power.countBoostPowerUsed` has a stray `2;` statement; `onOverloadClicked` still logs `"I am boosting!"`; `repeatLastTurnPower` and `getPlasmaBatteryShipsNegativePower` reuse `var i` in inner loops.
- `movement.getFullEngineThrust`'s function is named `getRemainingEngineThrust`; `wasted` in `assignThrust`/`unAssignThrust` is always 0; `changeSpeed`'s `facing`, `direction`, `oldspeed` and `canContract`'s `contraction` are unused.

**Duplication to fold together**
- `EWIconContainer.consumeGamedata` and `updateForShip` repeat the same five `ew.getOffensiveEW` calls per ship pair (one per type); a loop over the types would do. `updateForShip` reads the global `gamedata` while `consumeGamedata` takes it as an argument. Its constructor's `coordinateConverter` parameter is unused.
- `ShipIconContainer.getById` and `getIconById` are the same function. `getIconsInProximity` has a stray `;` after its `if`.
- `BlinkEffect` ≈ `TorpedoEffect` (identical particle code), and `MissileEffect` ≈ `BoltEffect` plus a trail. A shared base or helper would do.
- `BaseParticle`/`StarParticle` and `ParticleEmitter`/`StarParticleEmitter` are near-copies.
- `ShipDestroyedAnimation` and `ShipJumpAnimation` repeat the same forced-move position rule (`getDestroyedPosition`/`getJumpPosition`, which `FireAnimationHelper` also has) and the same fade-out code.
- `ShipSelectedSprite` sets `DEW`/`CCEW`, which it never uses (copied from `ShipEWSprite`).
- `SystemDestroyedEffect`'s `getSprite()` has identical structure/non-structure branches.
- `BallisticSprite`'s and `HexNumberSprite`'s text textures; `LineSprite`/`TextSprite`/`BallisticLineSprite` repeat webglSprite's show/hide/setPosition.
- The active-critical test `crit.turn <= T && (crit.turnend == 0 || crit.turnend >= T)` is copied about 8 times in `criticals.js` (loose `==`: `'0'` counts as 0, `null` as expired). One helper.

**Structure (do once the callers are ported)**
- Legacy-style subclassing (`Base.call(this)`, `Object.create(Base.prototype)`) is why `Animation`, `ParticleAnimation`, `ParticleEmitterContainer`, `Explosion`, `BoxSprite`, `PlainSprite` and the eight phase strategies are still constructor functions (nothing legacy calls `PhaseStrategy.call` any more). Turn them into classes when nothing calls them that way (`ported.test.ts` tells you).
- `AbstractCanvas.create()` builds every canvas through a jQuery HTML string with debug styling (red border, absolute position) even when it isn't appended.
- `Settings.set()` logs every change to the console.
- `coordinateConverter.hexlenght` (typo; other legacy code may read it, so rename everywhere at once).
- The legacy bundler (`bundle-legacy.js`, esbuild minify) renames some inner functions (`LineSprite` → `LineSprite2`), so `.name` differs between production and `?debug` legacy. Moot once the legacy bundle is gone.
- `seedRandom.js` (vendored seedrandom 2.2) → the npm package, after checking the sequences match.
- `LaserEffect` starts a `setInterval` per shot to fade its sound.
