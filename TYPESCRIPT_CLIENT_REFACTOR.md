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

**Dead or switched-off code**
- `BallisticIconContainer.js` keeps SUPERSEDED commented-out copies of `generateTerrainHexes` and `generateSplashHexes`; its `hexNumberIcons`/`hexNumbersGenerated` fields are never used; the mode table's 'Defensive Plasma Web'/'Defensive Sand Caster' entries have no text and a duplicated `color` key (`'', '#787800'`); and its two Flare branches for a ship target differ only in the sprite's z.
- `ShipIcon.js` loads `directionOfMovement.png` and `directionOfProw.png` as textures at load time and never uses them (the sprites load the images themselves); every texture there also sets `colorSpace` twice. `getMovements` is commented out, and the `ignore` parameters of `getFirstMovementOnTurn`/`getLastMovementOnTurn` are unused.
- `client/helper.js`: every `<script>` tag for it is commented out (old in-game help).
- `StarField`: `create()`/`render()` start with `return;`, and nothing constructs it. `StarParticle`/`StarParticleEmitter` exist only for it.
- `HexNumberSprite`: constructed nowhere, and its text path calls a commented-out `createTextureWithText` (ReferenceError).
- `graphics.showCanvas`/`hideCanvas`/`drawCone`: reference `canvasid`/`clearCanvas`/`mathlib.getDistance`, which don't exist. Never called.
- `gameOptions.applyShipTooltipOpacity`: its option is commented out.
- Commented-out "old version" copies at the bottom of `BoltEffect.js`, `LaserEffect.js`, `TorpedoEffect.js`, `ShipExplosion.js` (and a "rewriting but leaving original code" block in `damage.js`).
- `BlinkEffect.render()` computes an unused `explosionTime` next to a commented-out sound.
- `CameraPositionAnimation`'s `instantMove`, and `ShipMovementAnimation`'s `drawRoute` debug helper and first `turnCurve` (overwritten on the next line): never used. Commented-out "old version" blocks at the bottom of `ShipDestroyedAnimation.js` and `ShipJumpAnimation.js`, and a commented-out old constructor in `HexTargetedWeaponFireAnimation.js`.

**Duplication to fold together**
- `EWIconContainer.consumeGamedata` and `updateForShip` repeat the same five `ew.getOffensiveEW` calls per ship pair (one per type); a loop over the types would do. `updateForShip` reads the global `gamedata` while `consumeGamedata` takes it as an argument. Its constructor's `coordinateConverter` parameter is unused.
- `ShipIconContainer.getById` and `getIconById` are the same function. `getIconsInProximity` has a stray `;` after its `if`.
- `BlinkEffect` ≈ `TorpedoEffect` (identical particle code), and `MissileEffect` ≈ `BoltEffect` plus a trail. A shared base or helper would do.
- `BaseParticle`/`StarParticle` and `ParticleEmitter`/`StarParticleEmitter` are near-copies.
- `ShipDestroyedAnimation` and `ShipJumpAnimation` repeat the same forced-move position rule (`getDestroyedPosition`/`getJumpPosition`, which `FireAnimationHelper` also has) and the same fade-out code.
- `ShipSelectedSprite` sets `DEW`/`CCEW`, which it never uses (copied from `ShipEWSprite`).
- `SystemDestroyedEffect`'s `getSprite()` has identical structure/non-structure branches.
- `BallisticSprite`'s and `HexNumberSprite`'s text textures; `LineSprite`/`TextSprite`/`BallisticLineSprite` repeat webglSprite's show/hide/setPosition.

**Structure (do once the callers are ported)**
- Legacy-style subclassing (`Base.call(this)`, `Object.create(Base.prototype)`) is why `Animation`, `ParticleAnimation`, `ParticleEmitterContainer`, `Explosion`, `BoxSprite`, `PlainSprite` and the eight phase strategies are still constructor functions (nothing legacy calls `PhaseStrategy.call` any more). Turn them into classes when nothing calls them that way (`ported.test.ts` tells you).
- `AbstractCanvas.create()` builds every canvas through a jQuery HTML string with debug styling (red border, absolute position) even when it isn't appended.
- `Settings.set()` logs every change to the console.
- `coordinateConverter.hexlenght` (typo; other legacy code may read it, so rename everywhere at once).
- The legacy bundler (`bundle-legacy.js`, esbuild minify) renames some inner functions (`LineSprite` → `LineSprite2`), so `.name` differs between production and `?debug` legacy. Moot once the legacy bundle is gone.
- `seedRandom.js` (vendored seedrandom 2.2) → the npm package, after checking the sequences match.
- `LaserEffect` starts a `setInterval` per shot to fade its sound.
