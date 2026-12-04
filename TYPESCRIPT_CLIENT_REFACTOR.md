# TypeScript Client: Refactor Later

The port copied legacy behaviour exactly, bugs included, so the comparison tests stay meaningful. Anything that looks wrong goes here. Fixes are made on branch ts-client-fixes, in the TS client only (the user decided 2026-12-03 that it may leave legacy behind; legacy is patched only inside the tests, by tests/client/support/legacyFixes.ts), each with a test that pins the new behaviour; a fixed item is removed from this list (the log keeps the record).

**Likely bugs**
- gamedata.js: `setShipsFromJson` never shrinks `gamedata.ships` (the reset is commented out), so a payload with fewer ships keeps the old trailing ones (3081; kept as is: the user decided 2026-12-03 not to fix it); `getElintShips` caches forever once filled and rescans on every call when empty (115); `getFirstEnemyShip` (no callers) can return terrain (~214).
- gamedata.js commit checks: `doCommit` phase 1 shows the same "too many EW points set" header for the plain and the restricted EW lists (~2077–2093; kept as is: the user decided 2026-12-03 not to change it).
- weaponManager.js hit chance: `getShipHittingSide` sorts section numbers as strings (3020): kept as is, the user decided 2026-12-03 it may be intentional.

**Dead or switched-off code**
- `shipManager.isDisabled` on a base: returns false unless the primary C&C has BOTH `ShipDisabledOneTurn` and `ShipDisabled` (`!a || !b`); non-bases need only one. Looks inverted.
- `shipManager.getPrimaryCnC` sorts with a comparator that never returns 0, so tied C&Cs come out in engine order.
- `shipManager.isDestroyed` / `isDestroyedByDamage`: the null checks return `undefined`, not false.
- `shipManager.hasBetterInitive` has an unreachable `return 0`. ShipTooltip sorts with it as a comparator (Types holes 18): it returns true/false (1/0, never negative), so the tooltip's Ini order is not reliable.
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
- `StarField`: `create()`/`render()` start with `return;` (webglScene constructs it, but it draws nothing). `StarParticle`/`StarParticleEmitter` exist only for it and are never instantiated.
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
- model/ship.js, shipSystem.js and systemFactory.js each end with a commented-out "OLD VERSION - CHANGED DEC 2025" copy of the whole file; shipSystem.js also keeps an old commented `changeFiringMode`. `translateFCtoD100txt`'s comment promises a "(nebula)" marker whose line is commented out.
- `Weapon.updateFiringModeData` sets `uninterceptable` twice; `SystemFactory`'s rename guard's `staticSystem !== jsonSystem` is redundant (same object, same name).
- `EdfNetLinks.touchTolerance`'s direction dependence may never matter for whole-hex positions (every hex centre is within √3/2 of a centre-to-centre line or at least √3 away), so a fixed `√3/2 + 1e-9` might behave the same. Check against the PHP twin (`walkersStage7Harness.php`) before simplifying.
- antimatter.js keeps a commented-out `AntimatterWeapon.prototype.changeFiringMode` (with a `rngNormalPenaltyPenalty` typo); its logic lives in shipSystem.js's `updateFiringModeData` under `instanceof AntimatterWeapon`.
- ew.js: `getAllOEWandCCEW`'s function is named `getAllOffensiveEW`, `getDetectSEWentry`'s `geDetectSEWentry` (copy-paste/typo names); `removeEW`'s `var ew` shadows the global; `isTargetDistByOtherElint` reuses the outer `i` in a nested for-in; `getScannerOutput` doesn't skip null systems where `getElintModules` does.
- declarations.js: `readDeclarationsFire` is named `readDeclarationsEW` (274); an unused initial `dispShip` (295); `var e` declared twice in nested loops (69/92). fighterMissions.js `buttonInfo` keeps dead commented-out code (315).
- systemEnhancements.js `copyValue` recurses through the global `systemEnhancements.copyValue` rather than `this` (L437/L441). mineSweep.js computes `playerRows` before the `final <= 0` skip (L590).
- combatLog.js: the collapse feature is dead (`damageRows`, `COLLAPSE_ROWS_OVER` and the `.collapsible` click handler; nothing emits `.collapsible` while the collapse block is commented out); `var needed`/`var wWord` re-declared inside loops (~L308); `class="pubotes"` typo (L441); unused `damages` in `logAmmoExplosion` (L708). savedOrders.js: a redundant `typeof gamedata.getShip === 'function'` guard (555).
- gamedata.js: `if (bases)` is always true for an array (~994); `getMutedTeamColorRGB`'s grey branch (`s === 0`) is unreachable (639).
- officers.js `priceNote`: `max`/`outsider` computed but unused, the descriptive returns commented out, the remaining returns lack semicolons (L3684–3690); `pendingEvadeOb` loops over the `ship.movement` array with `for...in` and `==` (L1823).
- weaponManager.js: old copies of `calculateRamChance` (1409), `calculateBoardingAction` (1881), `calculateHitChange` (~2696–2931, "kept for reference") and `getAllHexTargetedBallistics` (5507–5525) sit in comment blocks; `getBlockedHexes` is dead by its own comment (6094); `targetHex`'s `toUnselect.push(...splitTargeted)` is dead (4749); unused `carrier` (4825/4836); `getFiringWeapon` ignores `fire` (5936); names copied wrong: `calculataBallisticHitChange` (1246), `isLoadedAlternate` named `isLoaded` (5913), `canSelfInterceptSingle` named `checkSelfIntercept` (3827), the live `getAllHexTargetedBallistics` anonymous (5557); `onSetModeAllClicked` checks the clicked `system.weapon` inside the loop (~76); `for...in` over `gamedata.selectedSystems` (3783/3797).
- confirm.js: the buy shell's `.buyDialogBase` and `.buyFilterInput` markup is commented out, so `setBuyBase`'s data, `paintBuySummary`'s Base Hull line and all of `addBuyFilter`/`filterBuyRows` are dead; `sub` built and unused (1186–1188); `enhLimit` unused in `doOnMinusEnhancement`; `paintBuySummary`'s `is-saving` branch likely unreachable; `pendingXxxOrders = []` lines immediately overwritten (3042, 3052, 3125); `railLabel(rail, idx)` ignores `idx` (2949); an empty `if (twoTurn) {}` in bayShipDock (3329); hangarDock's `allocated > flightCount` alert can never fire (4744); `catTotal` declared with `var` twice in hangarLaunchNoSplit (3803, 4188); hBlasterTransferList's drag engine is dead by its own comment (6417–6524).

**Duplication to fold together**
- The active-critical test (see criticals.ts `isActiveCritical`) is copied once more in `UI/reactJs/system/SystemInfo.tsx` (~510).
- The sustained-target "Current Target" check (`Object.keys(sustainedTarget).length > 0`, folded for lasers into `showSustainedTarget`) also appears in gravitic, particle, plasma, customs, customTrek and weaponManager; unchecked whether they are the same.

**Structure (do once the callers are ported)**
- ⚠️ PRIORITY: `UI/confirm.js` replaces the browser's own `window.confirm` with the dialog object (`window.confirm = {...}`) on game.php, gamelobby.php, creategame.php and games.php. Nothing breaks today (315 object-style uses; the only native calls are on admin pages that don't load it, and ladder.js checks `confirm.confirm` first), but any code, third-party script, extension or console call that uses the native `confirm("...")` there gets a TypeError or a truthy object (the action goes ahead unasked), and the TS typings still claim it is the browser function. Plan (user, 2026-11-30): once the callers are ported, publish the object under its own name (e.g. `window.fvDialogs`), move the callers to it with `window.confirm` kept as a temporary alias, then delete the alias so the native `confirm` comes back.
- Legacy-style subclassing (`Base.call(this)`, `Object.create(Base.prototype)`) is why the model's `ShipSystem`/`Weapon`/`Ballistic`/`Fighter` (subclassed by every system and weapon file), `Animation`, `ParticleAnimation`, `ParticleEmitterContainer`, `Explosion`, `BoxSprite`, `PlainSprite` and the eight phase strategies are still constructor functions (nothing legacy calls `PhaseStrategy.call` any more). Turn them into classes when nothing calls them that way (`ported.test.ts` tells you).
- `AbstractCanvas.create()` builds every canvas through a jQuery HTML string with debug styling (red border, absolute position) even when it isn't appended.
- `Settings.set()` logs every change to the console.
- `coordinateConverter.hexlenght` (typo; other legacy code may read it, so rename everywhere at once).
- The legacy bundler (`bundle-legacy.js`, esbuild minify) renames some inner functions (`LineSprite` → `LineSprite2`), so `.name` differs between production and `?debug` legacy. Moot once the legacy bundle is gone.
- `seedRandom.js` (vendored seedrandom 2.2) → the npm package, after checking the sequences match.
- `LaserEffect` starts a `setInterval` per shot to fade its sound.

### `ajaxInterface.js` (batch 37)
- `loadSavedFleet` calls back with `[]` on failure but the whole response on success; `getSavedFleets` passes `response.fleets`. Inconsistent callback contracts.
- The 300-poll stop is practically unreachable (after 40 polls the delay is 30 minutes).
- `summariseGroup` reads `battleDamage` bare (unguarded); its callers check first.
- Dead code: `construcGamedata2`, `startPollingGames`, `lastRequestTimeGames` (written, never read), and the commented-out old `_sendRequest`/`ajaxWithRetry` (lines 262-320).

### `UI/shipMovement.js`, `ShipMovementCallbacks.js`, `moveLock.js` (batch 38)
- Deployment (phase -1) draws the move icon twice, and `canChangeSpeed` is asked three times per draw.
- `eventmask` is dead and always throws (`cancelEvent` exists only inside `initMoveUI`). The port keeps the ReferenceError via `legacyBareGlobal`.
- `rotateleft` passes `right = true` (both files) - reads backwards; `rotateCallback` calls `stopPropagation` twice.
- `drawShipMovementUI` declares `var icon` four times in one function (one variable in legacy).

### `UI/fleetList.js` (batch 39)
- `applyView`'s "No units in this game." message can never show: a fleet block is hidden only under a team filter or On-map-only, so with no filter a fleet is always visible, and with no blocks the message is "No fleet data yet."
- `jQuery(function () { });` at the top of the file is an empty ready handler.
- `createFleetList` declares `var ship` in its first loop and reassigns it (undeclared) in a later one; the five helpers are page globals only because they are top-level function declarations.

### `UI/SelectFromShips.js`, `UI/vortexFacing.js`, `UI/gateSignal.js` (batch 40)
- SelectFromShips: `!parsedSelectedPos` is always false (`new hexagon.Offset` is always truthy).
- SelectFromShips: `update()` and `addEntryElement()` are no-ops; `this.selectedShip` is stored but never read (the model uses `phaseStrategy.selectedShip`). The constructor is named `HexPicker`, published as `SelectFromShips`.

### `UI/ShipTooltip.js`, `UI/shipTooltipMenu.js`, `UI/shipTooltipMovementMenu.js` (batch 41)
- `ShipTooltipMenu.prototype.isEmpty` always throws: the base `openSCS` button has `condition: null`, `[].concat(null)` is `[null]`, so `null.call` throws. Its filter callback gets no `this` (conditions see `undefined`), and the name is inverted (true when there ARE visible buttons).

### `UI/infowindow.js` (batch 42)
- `informPhase` repeats the same `h.html("TURN " + turn + ": " + getPhasename())` for phases 1-5 in five separate ifs; any other phase leaves the previous heading.
- `informFire` has no callers (and would throw on a missing shooter, target or weapon).
- `model/weapon/dualWeapon.js` and `duoWeapon.js` are entirely commented out (and so are their script tags in game.php): delete both.

### `UI/shipTooltipInitialOrdersMenu.js`, `UI/shipTooltipFireMenu.js`, `UI/ShipTooltipBallisticsMenu.js` (batch 43)
- Initial Orders: `targetNotFlight` and `hasCCEW` are never used; `addOEW`/`removeOEW`'s `type = "OEW"` default is unreachable (every caller passes a type).
- Ballistics: `maxHitchance` is computed and never used; launch hexes are recomputed several times per shot; mixes `$` and `jQuery`.
- Fire helpers, `clampHangarsToCap`: `if (take <= 0) continue` can't fire after the `running >= cap` break, and `if (total <= 0) continue` is dead (only hangars with capacity > 0 are added). The cap helpers are duplicated between the dock and recover closures.

### Officer pickers, `UI/replayUI.js`, `UI/botPanel.js`, `UI/moveTooltip.js`, `windowevents.js` (batch 44)
- The five pickers duplicate `position()` / `make()` / `header()` and `INSET` verbatim: one shared popover helper.
- Lucky picker: `stateChip` asks `officers.luckyArmed(ship)` again per row (render already has it); `luckyDisengage` asked twice per row. Electrician: `if (!b.disabled)` in the click handler is redundant.
- moveTooltip: the text is set twice.
- botPanel: `onLogUIClicked` re-declares its parameter with `var`.
- windowevents: the `navEntries.length` test is redundant under the try/catch.

### `UI/docViewer.js`, `UI/scenarioCard.js`, `savedFleets.js` (batch 45)
- docViewer dead code: `marked`'s zero-length-match guard, `count`'s `n < 99` (the score caps at 25), and `close()`'s `!fromHistory` test.
- savedFleets: `saveableShips` is never called from outside the file (dead) and is the only member without a gamedata guard; `saveSummary().excluded` only feeds the cache key (its text is commented out).

### `lobbyEnhancements.js`, `buyHelp.js`, `UI/mapPreview.js` (batch 46)
- lobbyEnhancements: commented-out DEPLOY cases and no-op cases (HANG_*, GUNSIGHT, MINE_ACC) only set markers.
- mapPreview: the label corner test is a roundabout `zxHex >= 1`.

### gamelobby, React panels, types-holes leftovers (LEAVE only after the gamelobby/React/types-holes wave)
- gamelobby: checkChoices' HANG_AS heavy-then-medium deduction (no effect) and the commented-out `checkChoices_LEGACY`; getShipByType's inner `var i`; `prepareClassName`'s identical branches; constructFleetList's unused `selectedSlot`/`.bind`; doBuy/Copy/EditShip's repeated enhancement+missile block (unused `nrOfLaunchers`, empty `else {}`, `perLauncher` = full amount kept by ruling); doEditShip's comma operator and `var` reuse; populateFleetDropdown's ignored argument and `newStatus`; `delete gamedata.ships[i]` holes (every loop skips them).
- React system menus: SystemActivation's redundant rule; MinorThoughtPulsar's dead propagate/clamp/PropagateButton; the four Propagate list copies (Propagate rules kept by ruling); ProximityMine's always-true `canPropagate`; JumpEngineMenu's duplicate guards; ShieldGeneratorList's dead imports/blocks; StructureSelfRepairList unreachable (kept by ruling) with swapped comparator names; SystemInfoButtons' 12 unbound handlers (intercept-all menu staying open kept by ruling); SystemIcon's double `initializeSystem`, render binds, and the `shipManager.isDestroyed(ship, system)` click guard (kept by ruling); SystemInfo's `getPosition` copies; SystemInfoMenu's unused styled pieces; WeaponList's unused `gamePhase`; CriticalEffectsSection's `showAll`; buildComplement's ultralight/normal reserved bays (kept by ruling).
- React ship window/UI: Mine/FighterDamageMenu near-copies and extra clamps; FighterIcon's `$docked`, `ignoreNextClick`, getWeapons/getNotWeapons, render binds; ShipSection's dead pickOuter branches and layout order (kept by ruling); ShipNotesPanel's turndelaycost ternary; ShipWindowEw's redundant 0.333 and global `EW_LABEL_COLORS`; ShipWindow's unreachable beginResize branch, `getHeaderTint` null, template row, `passive` on remove, onDragStart without a gesture check (harmless, kept by ruling); ShipThrust's double rotation, `disabled` div, no-op onMouseOver, `remainginRequired`; EwButtons' commented-out old version; FullScreen's commented-out old version.
- types-holes: `weaponManager.getFireOrderById` and `ShipTooltipMenu.isEmpty` (unused); the `|| []` / `|| {}` loop guards; `ReplayPhaseStrategy.setSelectShip` no-op; StarParticleEmitter `camera.setPosition`, ShipMovementAnimation Vector3 curve (look right on screen); three shim `AdditiveAlphaBlending`; `confirm.showConfirmOkCancel` stub and shadowFighterBomb's old-caller branch.

### Refactor ideas
- Model: a fighter flight is a Ship (`flight: true`), sharing the Ship constructor and fields, with flight-only fields (`flightSize`, `maxFlightSize`, `offensivebonus`, `freethrust`) read in `if (ship.flight)` branches. After the switch-over, consider a `Unit` base with `Ship` and `FighterFlight` on it (the user's suggestion, 2026-12-01); the types could then become a discriminated union on `flight`.
- Phase 5 (after the switch-over): turn the constructor-function class files (`model/weapon/*`, `model/system/*`, `model/shipSystem.ts`, `model/ship.ts`; 838 `X.call(this, ...)` in `model/`) into real `class ... extends` with declared fields. That types `this` (1,402 `this: Any`) and replaces `.call(this)` with `super()`. Wait until legacy is retired: upstream edits these files often (a 1:1 port keeps their changes mechanical to carry over), and classes change behaviour the comparison tests see (non-enumerable methods vs `for...in` / `jQuery.extend` copies, constructor names, key order). The original reason for functions (unported legacy subclasses calling `.call(this)`) is gone: the only such files, `duoWeapon.js` / `dualWeapon.js`, are commented out in game.php. Agreed with the user 2026-12-01.
- Domain collection classes (user's idea, types session 10): e.g. `MovementList extends Array<MovementEntry>` with `last()`, `first()`, `previous()` and guards, instead of the pure helpers in `model/accessors.ts`. After the switch-over (once plain arrays from legacy code and live comparison fixtures are gone); the helpers' call sites make it mechanical. Then the helpers can also throw on a broken assumption (today they must return what the index read returned).
