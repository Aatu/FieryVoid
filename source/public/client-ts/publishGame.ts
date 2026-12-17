/**
 * The game page's file loaders (publish.ts): loaders of the files only game.php loaded, plus the shared ones
 * (publishShared.ts). Imported only by entry/game.ts, so the other pages never download this code.
 */
import { gameOptions, registerGameOptionsBootstrap } from './gameOptions';
import { abstractCanvas } from './lib/AbstractCanvas';
import { coordinateConverter } from './lib/coordinateConverter';
import { graphics } from './lib/graphics';
import { HexagonMath } from './lib/HexagonMath';
import { installSeedRandom } from './lib/seedRandom';
import { Cube } from './model/hexagon/Cube';
import { Offset } from './model/hexagon/Offset';
import { createBallisticLineSprite } from './renderer/sprite/BallisticLineSprite';
import { createBallisticSprite } from './renderer/sprite/BallisticSprite';
import { createBoxSprite } from './renderer/sprite/BoxSprite';
import { createHexagonSprite } from './renderer/sprite/HexagonSprite';
import { createHexNumberSprite } from './renderer/sprite/HexNumberSprite';
import { createLineSprite } from './renderer/sprite/LineSprite';
import { createPlainSprite } from './renderer/sprite/PlainSprite';
import { createShipEWSprite } from './renderer/sprite/ShipEWSprite';
import { createShipIniOrderSprite } from './renderer/sprite/ShipIniOrderSprite';
import { createShipSelectedSprite } from './renderer/sprite/ShipSelectedSprite';
import { createTextSprite } from './renderer/sprite/TextSprite';
import { createWebglSprite } from './renderer/sprite/webglSprite';
import { AnimationStrategy, applyReplayPlaybackRate } from './renderer/animationStrategy/AnimationStrategy';
import { IdleAnimationStrategy } from './renderer/animationStrategy/IdleAnimationStrategy';
import { createReplayAnimationStrategy } from './renderer/animationStrategy/ReplayAnimationStrategy';
import { Animation } from './renderer/animationStrategy/animation/Animation';
import { createAllWeaponFireAgainstShipAnimation } from './renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation';
import { BaseParticle } from './renderer/animationStrategy/animation/BaseParticle';
import { createCameraPositionAnimation } from './renderer/animationStrategy/animation/CameraPositionAnimation';
import { FireAnimationHelper } from './renderer/animationStrategy/animation/FireAnimationHelper';
import { createHexTargetedWeaponFireAnimation } from './renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation';
import { createLogAnimation } from './renderer/animationStrategy/animation/LogAnimation';
import { createShipDestroyedAnimation } from './renderer/animationStrategy/animation/ShipDestroyedAnimation';
import { createShipJumpAnimation } from './renderer/animationStrategy/animation/ShipJumpAnimation';
import { createShipMovementAnimation } from './renderer/animationStrategy/animation/ShipMovementAnimation';
import { createParticleAnimation } from './renderer/animationStrategy/animation/ParticleAnimation';
import { createParticleEmitter } from './renderer/animationStrategy/animation/ParticleEmitter';
import { createParticleEmitterContainer } from './renderer/animationStrategy/animation/ParticleEmitterContainer';
import { createBlinkEffect } from './renderer/animationStrategy/animation/effects/BlinkEffect';
import { createBoltEffect } from './renderer/animationStrategy/animation/effects/BoltEffect';
import { createExplosion } from './renderer/animationStrategy/animation/effects/Explosion';
import { ImpactSparksEffect } from './renderer/animationStrategy/animation/effects/ImpactSparksEffect';
import { createLaserEffect } from './renderer/animationStrategy/animation/effects/LaserEffect';
import { createMissileEffect } from './renderer/animationStrategy/animation/effects/MissileEffect';
import { ShipExplosion } from './renderer/animationStrategy/animation/effects/ShipExplosion';
import { createShipJumpPoint } from './renderer/animationStrategy/animation/effects/ShipJumpPoint';
import { createSystemDestroyedEffect } from './renderer/animationStrategy/animation/effects/SystemDestroyedEffect';
import { createTorpedoEffect } from './renderer/animationStrategy/animation/effects/TorpedoEffect';
import { HexRegion } from './renderer/HexRegion';
import { DeploymentIcon } from './renderer/icon/DeploymentIcon';
import { createFlightIcon } from './renderer/icon/FlightIcon';
import { createDeploymentPhaseStrategy } from './renderer/phaseStrategy/DeploymentPhaseStrategy';
import { createMineDeployment } from './renderer/phaseStrategy/MineDeployment';
import { createAutoDeploy } from './renderer/phaseStrategy/AutoDeploy';
import { createReinforcementEntry } from './renderer/phaseStrategy/ReinforcementEntry';
import { createDeploymentDock, publishDeploymentDockGlobals } from './renderer/phaseStrategy/DeploymentDock';
import { createPhaseStrategy } from './renderer/phaseStrategy/PhaseStrategy';
import { createWaitingPhaseStrategy } from './renderer/phaseStrategy/WaitingPhaseStrategy';
import { createInitialPhaseStrategy } from './renderer/phaseStrategy/InitialPhaseStrategy';
import { createMovementPhaseStrategy } from './renderer/phaseStrategy/MovementPhaseStrategy';
import { createPreFiringPhaseStrategy } from './renderer/phaseStrategy/PreFiringPhaseStrategy';
import { createFirePhaseStrategy } from './renderer/phaseStrategy/FirePhaseStrategy';
import { createReplayPhaseStrategy } from './renderer/phaseStrategy/ReplayPhaseStrategy';
import { createBallisticIconContainer } from './renderer/icon/BallisticIconContainer';
import { createEWIconContainer } from './renderer/icon/EWIconContainer';
import { createShipIcon } from './renderer/icon/ShipIcon';
import { ShipIconContainer } from './renderer/icon/ShipIconContainer';
import { StarField } from './renderer/terrain/StarField';
import { createHexagonTexture, type HexagonTexture } from './renderer/texture/HexagonTexture';
import { simultaneousMovementRule } from './gameRules/SimultaneousMovementRule';
import { createSettings, type Settings } from './Settings';
import { webglHexGridRenderer } from './renderer/webglHexGridRenderer';
import { canvasHexGridRenderer } from './renderer/canvasHexGridRenderer';
import { installWebglSceneUiEventHandler, webglScene } from './renderer/webglScene';
import { createWebglScrolling } from './renderer/webglScrolling';
import { createWebglZooming } from './renderer/webglZooming';
import { phaseDirector } from './renderer/PhaseDirector';
import { legacyLowercaseAnimation } from './renderer/Animation';
import { createEw } from './ew';
import { createNebula } from './nebula';
import { createEmStorm } from './emStorm';
import { createShipMovementCallbacks } from './ShipMovementCallbacks';
import { createMoveLock } from './moveLock';
import { createUI } from './UI/shipMovement';
import { createSelectFromShips } from './UI/SelectFromShips';
import { createVortexFacing } from './UI/vortexFacing';
import { createGateSignal } from './UI/gateSignal';
import { createInfowindow } from './UI/infowindow';
import { createShipTooltip } from './UI/ShipTooltip';
import { createShipTooltipMenu } from './UI/shipTooltipMenu';
import { createShipTooltipMovementMenu } from './UI/shipTooltipMovementMenu';
import { createShipTooltipInitialOrdersMenu } from './UI/shipTooltipInitialOrdersMenu';
import { createShipTooltipFireMenu, publishShipTooltipFireMenuGlobals } from './UI/shipTooltipFireMenu';
import { createShipTooltipBallisticsMenu } from './UI/ShipTooltipBallisticsMenu';
import { createFighterMissionPicker } from './UI/fighterMissionPicker';
import { createAnalystPicker } from './UI/analystPicker';
import { createElectricianPicker } from './UI/electricianPicker';
import { createLuckyPicker } from './UI/luckyPicker';
import { createWarLeaderPicker } from './UI/warLeaderPicker';
import { moveTooltipHTML, registerMoveTooltipBootstrap } from './UI/moveTooltip';
import { createBotPanel, registerBotPanelBootstrap, LOG_PANEL_H_KEY, LOG_PANEL_H_LARGE_KEY, LOG_PANEL_H_KEYS_RETIRED } from './UI/botPanel';
import { createReplayUI } from './UI/replayUI';
import { getWindowDimensions, fvGetNavigationType, fvRefreshAfterRestore, registerWindowEventsBootstrap } from './windowevents';
import { createDeclarations, registerDeclarationsBootstrap } from './declarations';
import { createFighterMissions } from './fighterMissions';
import { createMineSweep } from './mineSweep';
import { createCombatLog, registerCombatLogBootstrap } from './combatLog';
import { createSavedOrders, registerSavedOrdersBootstrap } from './savedOrders';
import { createGamedata } from './gamedata';
import type { SharedGameData } from './types/gamedata';
import { createWeaponManager, _showHitChanceTooltip, _hideHitChanceTooltip } from './weaponManager';
import { createEdfNetLinks } from './model/EdfNetLinks';
import { legacyAnimationTarget, ensureHexagon, runLoaders, sharedLoaders, type FileLoaders } from './publishShared';

const gameOnlyLoaders: FileLoaders = {
    'client/lib/graphics.js': (target) => { target.graphics = graphics; },
    'client/lib/HexagonMath.js': (target) => { target.HexagonMath = HexagonMath; },
    'client/lib/AbstractCanvas.js': (target) => { target.AbstractCanvas = abstractCanvas; },
    'client/Settings.js': (target) => { target.Settings = createSettings(); },
    'client/gameOptions.js': (target) => {
        target.gameOptions = gameOptions;
        registerGameOptionsBootstrap();
    },
    // The renderer core (batch 15). None of these touch THREE or legacy globals while loading.
    'client/renderer/webglHexGridRenderer.js': (target) => { target.webglHexGridRenderer = webglHexGridRenderer; },
    'client/renderer/canvasHexGridRenderer.js': (target) => { target.canvasHexGridRenderer = canvasHexGridRenderer; },
    // A singleton; the legacy file also pointed window.uiEvents' handler at it after its IIFE.
    'client/renderer/webglScene.js': (target) => {
        target.webglScene = new webglScene();
        installWebglSceneUiEventHandler(target);
    },
    'client/renderer/webglScrolling.js': (target) => { target.webglSrcolling = createWebglScrolling(); },
    'client/renderer/webglZooming.js': (target) => { target.webglZooming = createWebglZooming(); },
    'client/renderer/PhaseDirector.js': (target) => { target.phaseDirector = phaseDirector; },
    'client/renderer/Animation.js': (target) => { target.animation = legacyLowercaseAnimation; },
    // Sprites: each legacy IIFE ran its load-time work and read its base class from the global
    // object while loading (`Object.create(webglSprite.prototype)`), so the loaders do the same.
    'client/renderer/sprite/webglSprite.js': (target) => { target.webglSprite = createWebglSprite(); },
    'client/renderer/sprite/HexagonSprite.js': (target) => { target.HexagonSprite = createHexagonSprite(target.webglSprite); },
    'client/renderer/sprite/ShipEWSprite.js': (target) => { target.ShipEWSprite = createShipEWSprite(target.webglSprite); },
    'client/renderer/sprite/ShipSelectedSprite.js': (target) => { target.ShipSelectedSprite = createShipSelectedSprite(target.webglSprite); },
    'client/renderer/sprite/ShipIniOrderSprite.js': (target) => { target.ShipIniOrderSprite = createShipIniOrderSprite(target.webglSprite); },
    'client/renderer/sprite/BoxSprite.js': (target) => { target.BoxSprite = createBoxSprite(target.webglSprite); },
    'client/renderer/sprite/PlainSprite.js': (target) => { target.PlainSprite = createPlainSprite(target.webglSprite); },
    'client/renderer/sprite/LineSprite.js': (target) => { target.LineSprite = createLineSprite(); },
    'client/renderer/sprite/BallisticSprite.js': (target) => { target.BallisticSprite = createBallisticSprite(target.HexagonSprite); },
    'client/renderer/sprite/BallisticLineSprite.js': (target) => { target.BallisticLineSprite = createBallisticLineSprite(); },
    'client/renderer/sprite/TextSprite.js': (target) => { target.TextSprite = createTextSprite(); },
    'client/renderer/sprite/HexNumberSprite.js': (target) => { target.HexNumberSprite = createHexNumberSprite(target.HexagonSprite); },
    'client/renderer/HexRegion.js': (target) => { target.HexRegion = HexRegion; },
    // ShipIcon starts its texture loads while loading, and FlightIcon builds its prototype from
    // ShipIcon's while loading, so both are factories run here, in script order.
    'client/renderer/icon/ShipIcon.js': (target) => { target.ShipIcon = createShipIcon(); },
    'client/renderer/icon/FlightIcon.js': (target) => { target.FlightIcon = createFlightIcon(target.ShipIcon); },
    'client/renderer/icon/DeploymentIcon.js': (target) => { target.DeploymentIcon = DeploymentIcon; },
    'client/lib/coordinateConverter.js': (target) => { target.coordinateConverter = coordinateConverter; },
    'client/renderer/icon/ShipIconContainer.js': (target) => { target.ShipIconContainer = ShipIconContainer; },
    // Builds its line colours with THREE while loading, as the legacy IIFE did.
    'client/renderer/icon/EWIconContainer.js': (target) => { target.EWIconContainer = createEWIconContainer(); },
    // A factory for the legacy IIFE's shared dust/nebula/storm texture caches; nothing in it needs THREE while loading.
    'client/renderer/icon/BallisticIconContainer.js': (target) => { target.BallisticIconContainer = createBallisticIconContainer(); },
    // Animation and the particle system. Each legacy IIFE read its base class from window while
    // loading. ParticleEmitter.js is listed twice in game.php; it is loaded once here (see its .ts).
    'client/renderer/animationStrategy/AnimationStrategy.js': (target) => {
        target.replayPlaybackRate = 1;
        target.applyReplayPlaybackRate = applyReplayPlaybackRate;
        target.AnimationStrategy = AnimationStrategy;
    },
    'client/renderer/animationStrategy/IdleAnimationStrategy.js': (target) => { target.IdleAnimationStrategy = IdleAnimationStrategy; },
    // Loads before animation/Animation.js, so `Animation` here is still the BROWSER'S built-in Web
    // Animations constructor - the legacy file built its helper prototypes from it (see the file).
    'client/renderer/animationStrategy/ReplayAnimationStrategy.js': (target) => { target.ReplayAnimationStrategy = createReplayAnimationStrategy(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/Animation.js': (target) => { legacyAnimationTarget(target).Animation = Animation; },
    // Replay animations.
    'client/renderer/animationStrategy/animation/ShipMovementAnimation.js': (target) => { target.ShipMovementAnimation = createShipMovementAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/LogAnimation.js': (target) => { target.LogAnimation = createLogAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/CameraPositionAnimation.js': (target) => { target.CameraPositionAnimation = createCameraPositionAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/ShipDestroyedAnimation.js': (target) => { target.ShipDestroyedAnimation = createShipDestroyedAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/ShipJumpAnimation.js': (target) => { target.ShipJumpAnimation = createShipJumpAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/FireAnimationHelper.js': (target) => { target.FireAnimationHelper = FireAnimationHelper; },
    'client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js': (target) => { target.AllWeaponFireAgainstShipAnimation = createAllWeaponFireAgainstShipAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js': (target) => { target.HexTargetedWeaponFireAnimation = createHexTargetedWeaponFireAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/ParticleEmitterContainer.js': (target) => { target.ParticleEmitterContainer = createParticleEmitterContainer(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/BaseParticle.js': (target) => { target.BaseParticle = BaseParticle; },
    // Dropped (DROPPED_GLOBALS): the old starfield's particles; renderer/terrain/StarField.ts needs none.
    'client/renderer/animationStrategy/animation/StarParticle.js': () => {},
    'client/renderer/animationStrategy/animation/ParticleEmitter.js': (target) => { target.ParticleEmitter = createParticleEmitter(legacyAnimationTarget(target).Animation, target.BaseParticle); },
    'client/renderer/animationStrategy/animation/StarParticleEmitter.js': () => {}, // dropped, as StarParticle.js
    'client/renderer/animationStrategy/animation/ParticleAnimation.js': (target) => { target.ParticleAnimation = createParticleAnimation(legacyAnimationTarget(target).Animation); },
    // Effects: base classes read from window while loading, collaborators at call time.
    'client/renderer/animationStrategy/animation/effects/Explosion.js': (target) => { target.Explosion = createExplosion(target.ParticleAnimation); },
    'client/renderer/animationStrategy/animation/effects/LaserEffect.js': (target) => { target.LaserEffect = createLaserEffect(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/effects/BoltEffect.js': (target) => { target.BoltEffect = createBoltEffect(target.ParticleAnimation); },
    'client/renderer/animationStrategy/animation/effects/MissileEffect.js': (target) => { target.MissileEffect = createMissileEffect(target.ParticleAnimation); },
    'client/renderer/animationStrategy/animation/effects/TorpedoEffect.js': (target) => { target.TorpedoEffect = createTorpedoEffect(target.ParticleAnimation); },
    'client/renderer/animationStrategy/animation/effects/BlinkEffect.js': (target) => { target.BlinkEffect = createBlinkEffect(target.ParticleAnimation); },
    'client/renderer/animationStrategy/animation/effects/ShipExplosion.js': (target) => { target.ShipExplosion = ShipExplosion; },
    'client/renderer/animationStrategy/animation/effects/SystemDestroyedEffect.js': (target) => { target.SystemDestroyedEffect = createSystemDestroyedEffect(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/effects/ShipJumpPoint.js': (target) => { target.ShipJumpPoint = createShipJumpPoint(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/effects/ImpactSparksEffect.js': (target) => { target.ImpactSparksEffect = ImpactSparksEffect; },
    'client/renderer/terrain/StarField.js': (target) => { target.StarField = StarField; },
    // The legacy file built its singleton with window.graphics while loading.
    'client/renderer/texture/HexagonTexture.js': (target) => { target.HexagonTexture = createHexagonTexture(target.graphics); },
    'client/model/hexagon/Cube.js': (target) => { ensureHexagon(target).Cube = Cube; },
    'client/model/hexagon/Offset.js': (target) => { ensureHexagon(target).Offset = Offset; },
    'client/gameRules/SimultaneousMovementRule.js': (target) => { target.SimultaneousMovementRule = simultaneousMovementRule; },
    'client/gamedata.js': (target) => { target.gamedata = createGamedata() as unknown as SharedGameData; }, // server fields arrive in parseServerData
    'client/model/EdfNetLinks.js': (target) => { target.EdfNetLinks = createEdfNetLinks(); },
    // Defines Math.seedrandom (no window global); the replay effects re-seed Math.random with it.
    'client/lib/seedRandom.js': (target) => { installSeedRandom((target as unknown as { Math?: Math }).Math ?? Math); },
    'client/nebula.js': (target) => { target.nebula = createNebula(); },   // game only (batch 36)
    'client/emStorm.js': (target) => { target.emStorm = createEmStorm(); },
    'client/ew.js': (target) => { target.ew = createEw(); },
    // weaponManager.js also defined two top-level function declarations (the hit-chance tooltip handlers).
    'client/weaponManager.js': (target) => {
        target.weaponManager = createWeaponManager();
        target._showHitChanceTooltip = _showHitChanceTooltip;
        target._hideHitChanceTooltip = _hideHitChanceTooltip;
    },
    // combatLog.js and savedOrders.js also registered jQuery ready handlers (the log's control bar and tooltip;
    // the save-turn button and the saved-orders panel).
    'client/combatLog.js': (target) => {
        target.combatLog = createCombatLog();
        registerCombatLogBootstrap();
    },
    // The legacy file also registered a jQuery ready handler for the declarations panel's controls.
    'client/declarations.js': (target) => {
        target.declarations = createDeclarations();
        registerDeclarationsBootstrap();
    },
    'client/fighterMissions.js': (target) => { target.fighterMissions = createFighterMissions(); },
    'client/savedOrders.js': (target) => {
        target.savedOrders = createSavedOrders();
        registerSavedOrdersBootstrap();
    },
    'client/mineSweep.js': (target) => { target.mineSweep = createMineSweep(); },
    // Game page only (batch 38): the movement UI. shipMovement.js ASSIGNS window.UI; vortexFacing.js and
    // gateSignal.js (still legacy, loaded later) add their parts to it.
    'client/ShipMovementCallbacks.js': (target) => { target.ShipMovementCallbacks = createShipMovementCallbacks(); },
    'client/moveLock.js': (target) => { target.moveLock = createMoveLock(); },
    'client/UI/shipMovement.js': (target) => { target.UI = createUI(); },
    // Game page only (batch 40). SelectFromShips' constructor is named HexPicker (its .name). vortexFacing.js
    // and gateSignal.js add their parts to window.UI, creating it if missing, as legacy did.
    // Game page only (batch 41). ShipTooltipMenu stays a constructor function: the still-legacy Initial
    // Orders, Fire and Ballistics menus call it with .call(this) and inherit through Object.create while loading.
    'client/UI/ShipTooltip.js': (target) => { target.ShipTooltip = createShipTooltip(); },
    'client/UI/shipTooltipMenu.js': (target) => { target.ShipTooltipMenu = createShipTooltipMenu(); },
    // Batch 43: the Initial Orders and Fire menus build on the TS base menu like the Movement menu. The Fire
    // menu reads target.HangarShared and writes six hangar helpers onto the target while loading, then
    // defines thirty more after its IIFE (publishShipTooltipFireMenuGlobals).
    'client/UI/shipTooltipInitialOrdersMenu.js': (target) => { target.ShipTooltipInitialOrdersMenu = createShipTooltipInitialOrdersMenu(target.ShipTooltipMenu); },
    'client/UI/shipTooltipFireMenu.js': (target) => { target.ShipTooltipFireMenu = createShipTooltipFireMenu(target.ShipTooltipMenu, target); publishShipTooltipFireMenuGlobals(target); },
    'client/UI/shipTooltipMovementMenu.js': (target) => { target.ShipTooltipMovementMenu = createShipTooltipMovementMenu(target.ShipTooltipMenu); },
    'client/UI/ShipTooltipBallisticsMenu.js': (target) => { target.ShipTooltipBallisticsMenu = createShipTooltipBallisticsMenu(); },
    // Game page only (batch 44): the five officer pickers (module IIFEs), and four small page files. moveTooltip.js,
    // botPanel.js and windowevents.js had top-level vars / function declarations (globals) and jQuery ready handlers
    // (registered here, like combatLog's); windowevents.js also added a window "pageshow" listener while loading.
    'client/UI/fighterMissionPicker.js': (target) => { target.FighterMissionPicker = createFighterMissionPicker(); },
    'client/UI/analystPicker.js': (target) => { target.AnalystPicker = createAnalystPicker(); },
    'client/UI/electricianPicker.js': (target) => { target.ElectricianPicker = createElectricianPicker(); },
    'client/UI/luckyPicker.js': (target) => { target.LuckyPicker = createLuckyPicker(); },
    'client/UI/warLeaderPicker.js': (target) => { target.WarLeaderPicker = createWarLeaderPicker(); },
    'client/UI/moveTooltip.js': (target) => {
        target.moveTooltipHTML = moveTooltipHTML;
        registerMoveTooltipBootstrap();
    },
    // Legacy registered the ready handler BEFORE assigning window.botPanel (the handler only runs at DOM ready).
    'client/UI/botPanel.js': (target) => {
        target.LOG_PANEL_H_KEY = LOG_PANEL_H_KEY;
        target.LOG_PANEL_H_LARGE_KEY = LOG_PANEL_H_LARGE_KEY;
        target.LOG_PANEL_H_KEYS_RETIRED = LOG_PANEL_H_KEYS_RETIRED;
        registerBotPanelBootstrap();
        target.botPanel = createBotPanel();
    },
    'client/UI/replayUI.js': (target) => { target.ReplayUI = createReplayUI(); },
    'client/windowevents.js': (target) => {
        target.getWindowDimensions = getWindowDimensions;
        target.fvGetNavigationType = fvGetNavigationType;
        target.fvRefreshAfterRestore = fvRefreshAfterRestore;
        registerWindowEventsBootstrap();
    },
    'client/UI/SelectFromShips.js': (target) => { target.SelectFromShips = createSelectFromShips(); },
    'client/UI/vortexFacing.js': (target) => {
        target.UI = target.UI || {};
        target.UI.vortexFacing = createVortexFacing();
    },
    'client/UI/gateSignal.js': (target) => {
        target.UI = target.UI || {};
        target.UI.gateSignal = createGateSignal();
    },
    // Game and lobby (batch 39). fleetList.js's five top-level function declarations were globals too; its
    // ready handlers and the delegated .confirm ship-name click are registered by the bootstrap.
    'client/UI/infowindow.js': (target) => { target.infowindow = createInfowindow(); },   // game only (batch 42)
    'client/renderer/phaseStrategy/PhaseStrategy.js': (target) => { target.PhaseStrategy = createPhaseStrategy(); },
    // Also defines the three window.validate… globals while loading, onto the target.
    'client/renderer/phaseStrategy/DeploymentPhaseStrategy.js': (target) => { target.DeploymentPhaseStrategy = createDeploymentPhaseStrategy(target.PhaseStrategy, target); },
    'client/renderer/phaseStrategy/MineDeployment.js': (target) => { target.MineDeployment = createMineDeployment(); },
    'client/renderer/phaseStrategy/AutoDeploy.js': (target) => { target.AutoDeploy = createAutoDeploy(); },
    'client/renderer/phaseStrategy/ReinforcementEntry.js': (target) => { target.ReinforcementEntry = createReinforcementEntry(); },
    // Reads window.HangarShared while loading (ported above); then four globals after its IIFE.
    'client/renderer/phaseStrategy/DeploymentDock.js': (target) => { target.DeploymentDock = createDeploymentDock(); publishDeploymentDockGlobals(target); },
    'client/renderer/phaseStrategy/WaitingPhaseStrategy.js': (target) => { target.WaitingPhaseStrategy = createWaitingPhaseStrategy(target.PhaseStrategy); },
    'client/renderer/phaseStrategy/InitialPhaseStrategy.js': (target) => { target.InitialPhaseStrategy = createInitialPhaseStrategy(target.PhaseStrategy); },
    'client/renderer/phaseStrategy/MovementPhaseStrategy.js': (target) => { target.MovementPhaseStrategy = createMovementPhaseStrategy(target.PhaseStrategy); },
    'client/renderer/phaseStrategy/PreFiringPhaseStrategy.js': (target) => { target.PreFiringPhaseStrategy = createPreFiringPhaseStrategy(target.PhaseStrategy); },
    'client/renderer/phaseStrategy/FirePhaseStrategy.js': (target) => { target.FirePhaseStrategy = createFirePhaseStrategy(target.PhaseStrategy); },
    'client/renderer/phaseStrategy/ReplayPhaseStrategy.js': (target) => { target.ReplayPhaseStrategy = createReplayPhaseStrategy(target.PhaseStrategy); },
};

/** Every loader the game page runs. */
export const gameLoaders: FileLoaders = { ...sharedLoaders, ...gameOnlyLoaders };

/** Load the game page's ported files (ported.json's `game` list), in order. */
export function loadGameFiles(files: readonly string[], target: Window = window): void {
    runLoaders(gameLoaders, files, target);
}
