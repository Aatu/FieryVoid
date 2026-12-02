/**
 * Stands in for the legacy files that have a TS version (TYPESCRIPT_CLIENT_PLAN.md, incremental
 * swapping). For each ported file, its loader does what loading the legacy file did: publish the
 * same globals, and repeat any load-time side effects (e.g. gameOptions.js registering a jQuery
 * ready handler). Unported legacy code then keeps working unchanged.
 *
 * Each page loads exactly the files its legacy page loaded, listed in client-ts/ported.json in
 * the page's script order (load-time effects keep their relative order). Doing MORE is not
 * harmless: e.g. the lobby never loaded the hexagon classes, and savedOrders.js (loaded in the
 * lobby) checks `window.hexagon` to decide what to do.
 */
import { gameOptions, registerGameOptionsBootstrap } from './gameOptions';
import { abstractCanvas } from './lib/AbstractCanvas';
import { coordinateConverter } from './lib/coordinateConverter';
import { graphics } from './lib/graphics';
import { HexagonMath } from './lib/HexagonMath';
import { mathlib } from './mathlib';
import { Cube } from './model/hexagon/Cube';
import { Offset } from './model/hexagon/Offset';
import { createBallisticLineSprite } from './renderer/sprite/BallisticLineSprite';
import { createBallisticSprite } from './renderer/sprite/BallisticSprite';
import { createBoxSprite } from './renderer/sprite/BoxSprite';
import { createHexagonSprite, type HexagonSpriteClass } from './renderer/sprite/HexagonSprite';
import { createHexNumberSprite } from './renderer/sprite/HexNumberSprite';
import { createLineSprite } from './renderer/sprite/LineSprite';
import { createPlainSprite } from './renderer/sprite/PlainSprite';
import { createShipEWSprite } from './renderer/sprite/ShipEWSprite';
import { createShipIniOrderSprite } from './renderer/sprite/ShipIniOrderSprite';
import { createShipSelectedSprite } from './renderer/sprite/ShipSelectedSprite';
import { createTextSprite } from './renderer/sprite/TextSprite';
import { createWebglSprite, type WebglSpriteClass } from './renderer/sprite/webglSprite';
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
import { StarParticle } from './renderer/animationStrategy/animation/StarParticle';
import { createStarParticleEmitter } from './renderer/animationStrategy/animation/StarParticleEmitter';
import { createBlinkEffect } from './renderer/animationStrategy/animation/effects/BlinkEffect';
import { createBoltEffect } from './renderer/animationStrategy/animation/effects/BoltEffect';
import { createExplosion, type ExplosionConstructor } from './renderer/animationStrategy/animation/effects/Explosion';
import { ImpactSparksEffect } from './renderer/animationStrategy/animation/effects/ImpactSparksEffect';
import { createLaserEffect } from './renderer/animationStrategy/animation/effects/LaserEffect';
import { createMissileEffect } from './renderer/animationStrategy/animation/effects/MissileEffect';
import { ShipExplosion } from './renderer/animationStrategy/animation/effects/ShipExplosion';
import { createShipJumpPoint } from './renderer/animationStrategy/animation/effects/ShipJumpPoint';
import { createSystemDestroyedEffect } from './renderer/animationStrategy/animation/effects/SystemDestroyedEffect';
import { createTorpedoEffect } from './renderer/animationStrategy/animation/effects/TorpedoEffect';
import { HexRegion } from './renderer/HexRegion';
import { DeploymentIcon } from './renderer/icon/DeploymentIcon';
import { createFlightIcon, type FlightIconConstructor } from './renderer/icon/FlightIcon';
import { createHangarShared } from './hangarShared';
import { createDeploymentPhaseStrategy, type DeploymentPhaseStrategyConstructor, type DeploymentSprite } from './renderer/phaseStrategy/DeploymentPhaseStrategy';
import { createMineDeployment } from './renderer/phaseStrategy/MineDeployment';
import { createAutoDeploy } from './renderer/phaseStrategy/AutoDeploy';
import { createReinforcementEntry } from './renderer/phaseStrategy/ReinforcementEntry';
import { createDeploymentDock, publishDeploymentDockGlobals } from './renderer/phaseStrategy/DeploymentDock';
import { createPhaseStrategy, type PhaseStrategyConstructor } from './renderer/phaseStrategy/PhaseStrategy';
import { createWaitingPhaseStrategy, type WaitingPhaseStrategyConstructor } from './renderer/phaseStrategy/WaitingPhaseStrategy';
import { createInitialPhaseStrategy, type InitialPhaseStrategyConstructor } from './renderer/phaseStrategy/InitialPhaseStrategy';
import { createMovementPhaseStrategy, type MovementPhaseStrategyConstructor } from './renderer/phaseStrategy/MovementPhaseStrategy';
import { createPreFiringPhaseStrategy, type PreFiringPhaseStrategyConstructor } from './renderer/phaseStrategy/PreFiringPhaseStrategy';
import { createFirePhaseStrategy, type FirePhaseStrategyConstructor } from './renderer/phaseStrategy/FirePhaseStrategy';
import { createReplayPhaseStrategy, type ReplayPhaseStrategyConstructor } from './renderer/phaseStrategy/ReplayPhaseStrategy';
import { createBallisticIconContainer, type BallisticIconContainerConstructor } from './renderer/icon/BallisticIconContainer';
import { createEWIconContainer } from './renderer/icon/EWIconContainer';
import { createShipIcon, type ShipIconConstructor } from './renderer/icon/ShipIcon';
import { ShipIconContainer } from './renderer/icon/ShipIconContainer';
import { StarField } from './renderer/terrain/StarField';
import { createHexagonTexture, type HexagonTexture } from './renderer/texture/HexagonTexture';
import { simultaneousMovementRule } from './gameRules/SimultaneousMovementRule';
import { damageManager } from './damage';
import { playerManager } from './player';
import { gameInfoManager } from './UI/gameInfo';
import { createConfirm } from './UI/confirm';
import { createSettings, type Settings } from './Settings';
import { uiEvents } from './uiEventRelay';
import { webglHexGridRenderer } from './renderer/webglHexGridRenderer';
import { canvasHexGridRenderer } from './renderer/canvasHexGridRenderer';
import { installWebglSceneUiEventHandler, webglScene } from './renderer/webglScene';
import { createWebglScrolling, type WebglScrolling } from './renderer/webglScrolling';
import { createWebglZooming, type WebglZooming } from './renderer/webglZooming';
import { phaseDirector } from './renderer/PhaseDirector';
import { legacyLowercaseAnimation } from './renderer/Animation';
import { ShipWindowManager } from './renderer/shipWindowManager';
import { createShipManager } from './ships';
import { createShipCriticals } from './criticals';
import { createShipSystems } from './systems';
import { createShipPower } from './power';
import { createEw } from './ew';
import { createNebula } from './nebula';
import { createEmStorm } from './emStorm';
import { createAjaxInterface, registerAjaxInterfaceBootstrap } from './ajaxInterface';
import { createShipMovementCallbacks, type ShipMovementCallbacksConstructor } from './ShipMovementCallbacks';
import { createMoveLock } from './moveLock';
import { createUI, type ShipMovementUI } from './UI/shipMovement';
import { createSelectFromShips, type HexPickerConstructor } from './UI/SelectFromShips';
import { createVortexFacing } from './UI/vortexFacing';
import { createGateSignal } from './UI/gateSignal';
import { createInfowindow } from './UI/infowindow';
import { createShipTooltip, type ShipTooltipConstructor } from './UI/ShipTooltip';
import { createShipTooltipMenu, type ShipTooltipMenuConstructor } from './UI/shipTooltipMenu';
import { createShipTooltipMovementMenu, type ShipTooltipMovementMenuConstructor } from './UI/shipTooltipMovementMenu';
import { createShipTooltipInitialOrdersMenu, type ShipTooltipInitialOrdersMenuConstructor } from './UI/shipTooltipInitialOrdersMenu';
import { createShipTooltipFireMenu, publishShipTooltipFireMenuGlobals, type ShipTooltipFireMenuConstructor } from './UI/shipTooltipFireMenu';
import { createShipTooltipBallisticsMenu, type ShipTooltipBallisticsMenuConstructor } from './UI/ShipTooltipBallisticsMenu';
import { createFighterMissionPicker } from './UI/fighterMissionPicker';
import { createAnalystPicker } from './UI/analystPicker';
import { createElectricianPicker } from './UI/electricianPicker';
import { createLuckyPicker } from './UI/luckyPicker';
import { createWarLeaderPicker } from './UI/warLeaderPicker';
import { moveTooltipHTML, registerMoveTooltipBootstrap } from './UI/moveTooltip';
import { createBotPanel, registerBotPanelBootstrap, LOG_PANEL_H_KEY, LOG_PANEL_H_LARGE_KEY, LOG_PANEL_H_KEYS_RETIRED } from './UI/botPanel';
import { createReplayUI, type ReplayUIConstructor } from './UI/replayUI';
import { getWindowDimensions, fvGetNavigationType, fvRefreshAfterRestore, registerWindowEventsBootstrap } from './windowevents';
import { runDocViewer } from './UI/docViewer';
import { createScenarioCard } from './UI/scenarioCard';
import { createSavedFleets, registerSavedFleetsBootstrap } from './savedFleets';
import { createBuyHelp } from './buyHelp';
import { createMapPreview } from './UI/mapPreview';
import { createLobbyEnhancements } from './lobbyEnhancements';
import {
    createFleetListManager, registerFleetListBootstrap, pointCostForPhpclass, dockedCraftStashValue,
    integratedFighterCarrierAdjust, isFullyReabsorbedIntegratedFlight, activeFlightValue
} from './UI/fleetList';
import { createDeclarations, registerDeclarationsBootstrap } from './declarations';
import { createFighterMissions } from './fighterMissions';
import { createBattleDamage } from './battleDamage';
import { createSystemEnhancements } from './systemEnhancements';
import { createMineSweep } from './mineSweep';
import { createCombatLog, registerCombatLogBootstrap } from './combatLog';
import { createSavedOrders, registerSavedOrdersBootstrap } from './savedOrders';
import { createGamedata } from './gamedata';
import type { GameData, SharedGameData } from './types/gamedata';
import { createGamelobby, createAnimation as createLobbyAnimation, registerGamelobbyBootstrap } from './gamelobby';
import { createOfficers } from './officers';
import { createWeaponManager, _showHitChanceTooltip, _hideHitChanceTooltip } from './weaponManager';
import { createShipMovement } from './movement';
import { createShip, cpdApplyShieldAdaptation, type Ship, type ShipConstructor } from './model/ship';
import { createShipSystemClasses, type ShipSystemConstructor, type FighterConstructor, type WeaponConstructor } from './model/shipSystem';
import { createSystemFactory, type SystemFactory } from './model/systemFactory';
import { createEdfNetLinks } from './model/EdfNetLinks';
import { createBaseSystemsClasses } from './model/system/baseSystems';
import { createDefensiveClasses } from './model/system/defensive';
import { createAmmoClasses } from './model/weapon/ammo';
import { createAmmoWeaponsClasses } from './model/weapon/ammoWeapons';
import { createLaserClasses } from './model/weapon/laser';
import { createParticleClasses } from './model/weapon/particle';
import { createMatterClasses } from './model/weapon/matter';
import { createPlasmaClasses } from './model/weapon/plasma';
import { createAntimatterClasses } from './model/weapon/antimatter';
import { createIonClasses } from './model/weapon/ion';
import { createSpecialClasses } from './model/weapon/special';
import { createSupportWeaponsClasses } from './model/weapon/supportWeapons';
import { createTorpedoClasses } from './model/weapon/torpedo';
import { createMissileClasses } from './model/weapon/missile';
import { createCustomsClasses } from './model/weapon/customs';
import { createCustomSWClasses } from './model/weapon/customSW';
import { createCustomNexusClasses } from './model/weapon/customNexus';
import { createCustomEscalationClasses } from './model/weapon/customEscalation';
import { createCustomDevelopmentClasses } from './model/weapon/customDevelopment';
import { createCustomBSGClasses } from './model/weapon/customBSG';
import { createCustomTrekClasses } from './model/weapon/customTrek';
import { createCustomCWClasses } from './model/weapon/customCW';
import { createPulseClasses } from './model/weapon/pulse';
import { createElectromagneticClasses } from './model/weapon/electromagnetic';
import { createAoeClasses } from './model/weapon/aoe';
import { createMolecularClasses } from './model/weapon/molecular';
import { createGraviticClasses } from './model/weapon/gravitic';
import type { BayShipOrder } from './types/system';

/** window.shipManager: ships.ts plus the namespaces the loader adds (types holes 18). */
export type ShipManager = ReturnType<typeof createShipManager> & {
    movement: ReturnType<typeof createShipMovement>;
    criticals: ReturnType<typeof createShipCriticals>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    systems: any; // provisional: typed in a later session
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    power: any; // provisional: typed in a later session
    /** Set to 0 by gamedata's reset (ships.ts's own `initiated` field is commented out). */
    initiated?: number;
};

declare global {
    interface Window {
        mathlib: typeof mathlib;
        HexagonMath: typeof HexagonMath;
        coordinateConverter: typeof coordinateConverter;
        hexagon: { Offset: typeof Offset; Cube: typeof Cube };
        graphics: typeof graphics;
        AbstractCanvas: typeof abstractCanvas;
        Settings: Settings;
        gameOptions: typeof gameOptions;
        uiEvents: typeof uiEvents;
        webglHexGridRenderer: typeof webglHexGridRenderer;
        canvasHexGridRenderer: typeof canvasHexGridRenderer;
        webglScene: webglScene;
        webglSrcolling: WebglScrolling;
        webglZooming: WebglZooming;
        phaseDirector: typeof phaseDirector;
        animation: typeof legacyLowercaseAnimation;
        ShipWindowManager: typeof ShipWindowManager;
        webglSprite: WebglSpriteClass;
        HexagonSprite: HexagonSpriteClass;
        ShipEWSprite: ReturnType<typeof createShipEWSprite>;
        ShipSelectedSprite: ReturnType<typeof createShipSelectedSprite>;
        ShipIniOrderSprite: ReturnType<typeof createShipIniOrderSprite>;
        BoxSprite: ReturnType<typeof createBoxSprite>;
        PlainSprite: ReturnType<typeof createPlainSprite>;
        LineSprite: ReturnType<typeof createLineSprite>;
        BallisticSprite: ReturnType<typeof createBallisticSprite>;
        BallisticLineSprite: ReturnType<typeof createBallisticLineSprite>;
        TextSprite: ReturnType<typeof createTextSprite>;
        HexNumberSprite: ReturnType<typeof createHexNumberSprite>;
        HexRegion: typeof HexRegion;
        StarField: typeof StarField;
        HexagonTexture: HexagonTexture;
        SimultaneousMovementRule: typeof simultaneousMovementRule;
        damageManager: typeof damageManager;
        playerManager: typeof playerManager;
        gameInfoManager: typeof gameInfoManager;
        // The game managers (batch 29), fresh objects per load (they hold UI state).
        ew: ReturnType<typeof createEw>;
        // Batch 36.
        nebula: ReturnType<typeof createNebula>;
        emStorm: ReturnType<typeof createEmStorm>;
        ajaxInterface: ReturnType<typeof createAjaxInterface>;
        ShipMovementCallbacks: ShipMovementCallbacksConstructor;
        moveLock: ReturnType<typeof createMoveLock>;
        SelectFromShips: HexPickerConstructor;
        infowindow: ReturnType<typeof createInfowindow>;
        ShipTooltip: ShipTooltipConstructor;
        ShipTooltipMenu: ShipTooltipMenuConstructor;
        ShipTooltipMovementMenu: ShipTooltipMovementMenuConstructor;
        ShipTooltipInitialOrdersMenu: ShipTooltipInitialOrdersMenuConstructor;
        ShipTooltipFireMenu: ShipTooltipFireMenuConstructor;
        ShipTooltipBallisticsMenu: ShipTooltipBallisticsMenuConstructor;
        FighterMissionPicker: ReturnType<typeof createFighterMissionPicker>;
        AnalystPicker: ReturnType<typeof createAnalystPicker>;
        ElectricianPicker: ReturnType<typeof createElectricianPicker>;
        LuckyPicker: ReturnType<typeof createLuckyPicker>;
        WarLeaderPicker: ReturnType<typeof createWarLeaderPicker>;
        moveTooltipHTML: string;
        LOG_PANEL_H_KEY: string;
        LOG_PANEL_H_LARGE_KEY: string;
        LOG_PANEL_H_KEYS_RETIRED: string[];
        botPanel: ReturnType<typeof createBotPanel>;
        ReplayUI: ReplayUIConstructor;
        getWindowDimensions: typeof getWindowDimensions;
        fvGetNavigationType: typeof fvGetNavigationType;
        fvRefreshAfterRestore: typeof fvRefreshAfterRestore;
        scenarioCard: ReturnType<typeof createScenarioCard>;
        savedFleets: ReturnType<typeof createSavedFleets>;
        buyHelp: ReturnType<typeof createBuyHelp>;
        mapPreview: ReturnType<typeof createMapPreview>;
        lobbyEnhancements: ReturnType<typeof createLobbyEnhancements>;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        fvDocs: any;
        // Defined by shipTooltipFireMenu.js, inside its IIFE and after it.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hangarBoxesPerCraftFromUnitSize: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hangarBoxesPerCraftForEntry: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        flightRegeneratesWhileDocked: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        flightFullRosterCount: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hangarBoxesForQueuedCraft: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hangarUsedBoxesOnBay: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findEligibleCarriersForDock: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findEligibleFlightsForDocking: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isLCVRailSystem: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lcvRailFree: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lcvRailLaunchable: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hasLaunchableLCVRail: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hasLaunchableFighterHangar: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lcvRemainingThrust: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findEligibleLCVRailsForDock: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findEligibleLCVsForRecover: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lcvQueuedDockRail: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        clearQueuedLcvDock: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lcvRailLabel: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isDockingBaySystem: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayShipBoxes: (...args: any[]) => any;
        bayOrderBoxes: (order: BayShipOrder | undefined) => number;
        bayOrderClass: (order: BayShipOrder | undefined) => string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayShipOrderFor: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayShipClassThisTurn: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayShipRateLeft: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayFreeBoxesForShips: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayCanTakeShipNow: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isShipDockableInSomeBay: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findEligibleBaysForShipDock: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findEligibleBayShipsForRecover: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayQueuedDock: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        clearQueuedBayShipDock: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        bayLaunchableShips: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hasLaunchableBayShip: (...args: any[]) => any;
        // baseSystems.js (batch 27), read by the Initial Orders menu.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ElintScanner: any;
        fleetListManager: ReturnType<typeof createFleetListManager>;
        pointCostForPhpclass: typeof pointCostForPhpclass;
        dockedCraftStashValue: typeof dockedCraftStashValue;
        integratedFighterCarrierAdjust: typeof integratedFighterCarrierAdjust;
        isFullyReabsorbedIntegratedFlight: typeof isFullyReabsorbedIntegratedFlight;
        activeFlightValue: typeof activeFlightValue;
        // UI/shipMovement.js creates it; vortexFacing.js and gateSignal.js add to it.
        UI: {
            shipMovement: ShipMovementUI;
            // provisional: vortexFacing and gateSignal not typed yet (added after shipMovement, hence optional)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            vortexFacing?: any;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            gateSignal?: any;
        };
        declarations: ReturnType<typeof createDeclarations>;
        fighterMissions: ReturnType<typeof createFighterMissions>;
        // Batch 30.
        battleDamage: ReturnType<typeof createBattleDamage>;
        systemEnhancements: ReturnType<typeof createSystemEnhancements>;
        mineSweep: ReturnType<typeof createMineSweep>;
        // Batch 31.
        combatLog: ReturnType<typeof createCombatLog>;
        savedOrders: ReturnType<typeof createSavedOrders>;
        // Batch 32. The page's game state (types track session 6: types/gamedata.ts).
        gamedata: SharedGameData;
        // Batch 33.
        officers: ReturnType<typeof createOfficers>;
        // Batch 34.
        weaponManager: ReturnType<typeof createWeaponManager>;
        // Types holes 18: ships.ts with the namespaces the loader hangs on it (movement, criticals, systems, power).
        shipManager: ShipManager;
        _showHitChanceTooltip: typeof _showHitChanceTooltip;
        _hideHitChanceTooltip: typeof _hideHitChanceTooltip;
        // The model core (batch 20). Constructor functions the still-legacy system and weapon classes subclass.
        cpdApplyShieldAdaptation: typeof cpdApplyShieldAdaptation;
        Ship: ShipConstructor;
        ShipSystem: ShipSystemConstructor;
        Fighter: FighterConstructor;
        SuperHeavyFighter: FighterConstructor;
        Weapon: WeaponConstructor;
        Ballistic: WeaponConstructor;
        SystemFactory: SystemFactory;
        EdfNetLinks: ReturnType<typeof createEdfNetLinks>;
        // System and weapon class files (batch 21): constructor functions, loosely typed until Phase 2. Only the
        // ones ported code names through window are declared; each file's loader publishes all of its classes.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Shield: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ThoughtShield: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hpcSelfInterceptQueue: any[];
        hpcSelfInterceptTimer: number | null;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Pulse: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Particle: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Ammo: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        AntimatterWeapon: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Electromagnetic: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        FighterMissileRack: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Gravitic: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Laser: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        VorlonLightningCombination: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Matter: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Molecular: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        MolecularSlicerBeamL: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Plasma: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Torpedo: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ThirdspaceShield: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Engine: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Scanner: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        CnC: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Thruster: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        JumpEngine: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ThirdspaceShieldGenerator: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        MissileLauncher: any;
        SLICER_SET_DAMAGE_BLOCK: number;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        slicerSelfInterceptQueue: any[];
        slicerSelfInterceptTimer: number | null;
        // window.Animation is the browser's Web Animations class in lib.dom; the legacy file
        // replaced it, and so does the loader below (see legacyAnimationTarget).
        ParticleEmitterContainer: ReturnType<typeof createParticleEmitterContainer>;
        BaseParticle: typeof BaseParticle;
        StarParticle: typeof StarParticle;
        ParticleEmitter: ReturnType<typeof createParticleEmitter>;
        StarParticleEmitter: ReturnType<typeof createStarParticleEmitter>;
        ParticleAnimation: ReturnType<typeof createParticleAnimation>;
        Explosion: ExplosionConstructor;
        LaserEffect: ReturnType<typeof createLaserEffect>;
        BoltEffect: ReturnType<typeof createBoltEffect>;
        MissileEffect: ReturnType<typeof createMissileEffect>;
        TorpedoEffect: ReturnType<typeof createTorpedoEffect>;
        BlinkEffect: ReturnType<typeof createBlinkEffect>;
        ShipExplosion: typeof ShipExplosion;
        SystemDestroyedEffect: ReturnType<typeof createSystemDestroyedEffect>;
        ShipJumpPoint: ReturnType<typeof createShipJumpPoint>;
        ImpactSparksEffect: typeof ImpactSparksEffect;
        ShipMovementAnimation: ReturnType<typeof createShipMovementAnimation>;
        LogAnimation: ReturnType<typeof createLogAnimation>;
        CameraPositionAnimation: ReturnType<typeof createCameraPositionAnimation>;
        ShipDestroyedAnimation: ReturnType<typeof createShipDestroyedAnimation>;
        ShipJumpAnimation: ReturnType<typeof createShipJumpAnimation>;
        FireAnimationHelper: typeof FireAnimationHelper;
        HexTargetedWeaponFireAnimation: ReturnType<typeof createHexTargetedWeaponFireAnimation>;
        AllWeaponFireAgainstShipAnimation: ReturnType<typeof createAllWeaponFireAgainstShipAnimation>;
        ShipIcon: ShipIconConstructor;
        FlightIcon: FlightIconConstructor;
        DeploymentIcon: typeof DeploymentIcon;
        ShipIconContainer: typeof ShipIconContainer;
        EWIconContainer: ReturnType<typeof createEWIconContainer>;
        BallisticIconContainer: BallisticIconContainerConstructor;
        replayPlaybackRate: number;
        applyReplayPlaybackRate: typeof applyReplayPlaybackRate;
        AnimationStrategy: typeof AnimationStrategy;
        IdleAnimationStrategy: typeof IdleAnimationStrategy;
        ReplayAnimationStrategy: ReturnType<typeof createReplayAnimationStrategy>;
        PhaseStrategy: PhaseStrategyConstructor;
        HangarShared: ReturnType<typeof createHangarShared>;
        DeploymentPhaseStrategy: DeploymentPhaseStrategyConstructor;
        MineDeployment: ReturnType<typeof createMineDeployment>;
        AutoDeploy: ReturnType<typeof createAutoDeploy>;
        ReinforcementEntry: ReturnType<typeof createReinforcementEntry>;
        DeploymentDock: ReturnType<typeof createDeploymentDock>;
        // Defined by DeploymentDock.js after its IIFE, and by DeploymentPhaseStrategy.js inside it.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        refreshAllHangarTooltips: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        selectShipInDeploymentPhase: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        refreshDeploymentUIForDeployStart: (...args: any[]) => any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        refreshFiringHangarTooltips: (...args: any[]) => any;
        validateMineDeploymentHex: (hex: Offset, deploymentSprites: DeploymentSprite[]) => boolean;
        validateAllDeploymentGlobal: (gamedataRef: GameData, deploymentSprites: DeploymentSprite[]) => boolean;
        validateDeploymentPositionForShip: (ship: Ship | null, hex: Offset | null) => boolean;
        WaitingPhaseStrategy: WaitingPhaseStrategyConstructor;
        InitialPhaseStrategy: InitialPhaseStrategyConstructor;
        MovementPhaseStrategy: MovementPhaseStrategyConstructor;
        PreFiringPhaseStrategy: PreFiringPhaseStrategyConstructor;
        FirePhaseStrategy: FirePhaseStrategyConstructor;
        ReplayPhaseStrategy: ReplayPhaseStrategyConstructor;
    }
}

/** window.Animation as the legacy code sees it: FV's Animation, not the browser's. */
function legacyAnimationTarget(target: Window): { Animation: typeof Animation } {
    return target as unknown as { Animation: typeof Animation };
}

// Same as the legacy files' `if (typeof window.hexagon === 'undefined') window.hexagon = {};`
function ensureHexagon(target: Window): Window['hexagon'] {
    if (typeof target.hexagon === 'undefined') target.hexagon = {} as Window['hexagon'];
    return target.hexagon;
}

/** What loading each ported legacy file did, keyed by its path in game.php / gamelobby.php. */
const fileLoaders: Record<string, (target: Window) => void> = {
    'client/lib/graphics.js': (target) => { target.graphics = graphics; },
    'client/lib/HexagonMath.js': (target) => { target.HexagonMath = HexagonMath; },
    'client/lib/AbstractCanvas.js': (target) => { target.AbstractCanvas = abstractCanvas; },
    'client/Settings.js': (target) => { target.Settings = createSettings(); },
    'client/gameOptions.js': (target) => {
        target.gameOptions = gameOptions;
        registerGameOptionsBootstrap();
    },
    'client/uiEventRelay.js': (target) => { target.uiEvents = uiEvents; },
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
    'client/renderer/shipWindowManager.js': (target) => { target.ShipWindowManager = ShipWindowManager; },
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
    'client/renderer/animationStrategy/animation/StarParticle.js': (target) => { target.StarParticle = StarParticle; },
    'client/renderer/animationStrategy/animation/ParticleEmitter.js': (target) => { target.ParticleEmitter = createParticleEmitter(legacyAnimationTarget(target).Animation, target.BaseParticle); },
    'client/renderer/animationStrategy/animation/StarParticleEmitter.js': (target) => { target.StarParticleEmitter = createStarParticleEmitter(legacyAnimationTarget(target).Animation, target.StarParticle); },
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
    'client/mathlib.js': (target) => { target.mathlib = mathlib; },
    'client/model/EdfNetLinks.js': (target) => { target.EdfNetLinks = createEdfNetLinks(); },
    // Game page only (batch 29). Plain object literals in legacy; nothing they touch runs while loading.
    // Both pages (batch 37). The legacy file also added a visibilitychange listener while loading.
    // Lobby only (batch 47): gamelobby.js defined the lobby's window.gamedata and a stub window.animation, then registered
    // a jQuery ready handler (the React ship-window / system-info bootstrap).
    'client/gamelobby.js': (target) => {
        target.gamedata = createGamelobby() as unknown as SharedGameData; // a LobbyGameData; Window.gamedata is the game page's type (types/gamedata.ts)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        target.animation = createLobbyAnimation() as any;
        registerGamelobbyBootstrap();
    },
    'client/ajaxInterface.js': (target) => {
        target.ajaxInterface = createAjaxInterface();
        registerAjaxInterfaceBootstrap();
    },
    'client/nebula.js': (target) => { target.nebula = createNebula(); },   // game only (batch 36)
    'client/emStorm.js': (target) => { target.emStorm = createEmStorm(); },
    'client/ew.js': (target) => { target.ew = createEw(); },
    // weaponManager.js also defined two top-level function declarations (the hit-chance tooltip handlers).
    'client/weaponManager.js': (target) => {
        target.weaponManager = createWeaponManager();
        target._showHitChanceTooltip = _showHitChanceTooltip;
        target._hideHitChanceTooltip = _hideHitChanceTooltip;
    },
    'client/damage.js': (target) => { target.damageManager = damageManager; },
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
    'client/player.js': (target) => { target.playerManager = playerManager; },
    // A fresh object per load: systems.js, movement.js, power.js and criticals.js add namespaces to it while loading.
    'client/ships.js': (target) => { target.shipManager = createShipManager() as ShipManager; }, // the namespaces are added by the loaders below
    // Namespaces the legacy files hung on window.shipManager while loading (ported above, listed earlier on both pages),
    // in each page's order (game.php: movement, criticals, systems, power; the lobby: criticals, systems, power, movement).
    'client/movement.js': (target) => { target.shipManager.movement = createShipMovement(); },
    'client/criticals.js': (target) => { target.shipManager.criticals = createShipCriticals(); },
    'client/systems.js': (target) => { target.shipManager.systems = createShipSystems(); },
    // Game and lobby (batch 30); plain object literals, nothing runs while loading.
    'client/battleDamage.js': (target) => { target.battleDamage = createBattleDamage(); },
    'client/systemEnhancements.js': (target) => { target.systemEnhancements = createSystemEnhancements(); },
    'client/officers.js': (target) => { target.officers = createOfficers(); },   // game and lobby (batch 33)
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
    // Game and lobby (batch 45). docViewer.js was one IIFE called with (window, document): run as is, it returns
    // early if fvDocs exists, publishes window.fvDocs and runs its init now or at DOMContentLoaded.
    // savedFleets.js also registered a jQuery ready handler (game.php's Save Fleet panel).
    'client/UI/scenarioCard.js': (target) => { target.scenarioCard = createScenarioCard(); },
    'client/savedFleets.js': (target) => {
        target.savedFleets = createSavedFleets();
        registerSavedFleetsBootstrap();
    },
    'client/UI/docViewer.js': (target) => { runDocViewer(target, document); },
    // Lobby page only (batch 46): three object literals.
    'client/lobbyEnhancements.js': (target) => { target.lobbyEnhancements = createLobbyEnhancements(); },
    'client/buyHelp.js': (target) => { target.buyHelp = createBuyHelp(); },
    'client/UI/mapPreview.js': (target) => { target.mapPreview = createMapPreview(); },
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
    'client/power.js': (target) => { target.shipManager.power = createShipPower(); },
    // Game and lobby (batch 39). fleetList.js's five top-level function declarations were globals too; its
    // ready handlers and the delegated .confirm ship-name click are registered by the bootstrap.
    'client/UI/infowindow.js': (target) => { target.infowindow = createInfowindow(); },   // game only (batch 42)
    'client/UI/fleetList.js': (target) => {
        target.pointCostForPhpclass = pointCostForPhpclass;
        target.dockedCraftStashValue = dockedCraftStashValue;
        target.integratedFighterCarrierAdjust = integratedFighterCarrierAdjust;
        target.isFullyReabsorbedIntegratedFlight = isFullyReabsorbedIntegratedFlight;
        target.activeFlightValue = activeFlightValue;
        target.fleetListManager = createFleetListManager();
        registerFleetListBootstrap();
    },
    'client/UI/gameInfo.js': (target) => { target.gameInfoManager = gameInfoManager; },
    // Replaces the browser's window.confirm (batch 35); the DOM typings keep the browser's type, hence the cast.
    'client/UI/confirm.js': (target) => { (target as unknown as Record<string, unknown>).confirm = createConfirm(); },
    // The model core. ship.js defined a function declaration and a var; shipSystem.js five constructor functions,
    // whose prototypes the still-legacy system and weapon files extend while loading (so these must come first).
    'client/model/ship.js': (target) => {
        target.cpdApplyShieldAdaptation = cpdApplyShieldAdaptation;
        target.Ship = createShip();
    },
    'client/model/shipSystem.js': (target) => {
        const classes = createShipSystemClasses();
        target.ShipSystem = classes.ShipSystem;
        target.Fighter = classes.Fighter;
        target.SuperHeavyFighter = classes.SuperHeavyFighter;
        target.Weapon = classes.Weapon;
        target.Ballistic = classes.Ballistic;
    },
    'client/model/systemFactory.js': (target) => { target.SystemFactory = createSystemFactory(); },
    // System and weapon class files: each legacy file defined its classes (and plasma.js two state globals) as
    // top-level globals, in this order, subclassing the model's constructors while loading.
    'client/model/system/baseSystems.js': (target) => { publishAll(target, createBaseSystemsClasses(target)); },
    'client/model/system/defensive.js': (target) => { publishAll(target, createDefensiveClasses(target)); },
    'client/model/weapon/ammo.js': (target) => { publishAll(target, createAmmoClasses(target)); },
    'client/model/weapon/ammoWeapons.js': (target) => { publishAll(target, createAmmoWeaponsClasses(target)); },
    'client/model/weapon/laser.js': (target) => { publishAll(target, createLaserClasses(target)); },
    'client/model/weapon/particle.js': (target) => { publishAll(target, createParticleClasses(target)); },
    'client/model/weapon/matter.js': (target) => { publishAll(target, createMatterClasses(target)); },
    'client/model/weapon/plasma.js': (target) => { publishAll(target, createPlasmaClasses(target)); },
    'client/model/weapon/special.js': (target) => { publishAll(target, createSpecialClasses(target)); },
    'client/model/weapon/supportWeapons.js': (target) => { publishAll(target, createSupportWeaponsClasses(target)); },
    'client/model/weapon/torpedo.js': (target) => { publishAll(target, createTorpedoClasses(target)); },
    'client/model/weapon/pulse.js': (target) => { publishAll(target, createPulseClasses(target)); },
    'client/model/weapon/electromagnetic.js': (target) => { publishAll(target, createElectromagneticClasses(target)); },
    'client/model/weapon/aoe.js': (target) => { publishAll(target, createAoeClasses(target)); },
    'client/model/weapon/molecular.js': (target) => { publishAll(target, createMolecularClasses(target)); },
    'client/model/weapon/antimatter.js': (target) => { publishAll(target, createAntimatterClasses(target)); },
    'client/model/weapon/gravitic.js': (target) => { publishAll(target, createGraviticClasses(target)); },
    'client/model/weapon/missile.js': (target) => { publishAll(target, createMissileClasses(target)); },
    'client/model/weapon/ion.js': (target) => { publishAll(target, createIonClasses(target)); },
    'client/model/weapon/customs.js': (target) => { publishAll(target, createCustomsClasses(target)); },
    'client/model/weapon/customSW.js': (target) => { publishAll(target, createCustomSWClasses(target)); },
    'client/model/weapon/customNexus.js': (target) => { publishAll(target, createCustomNexusClasses(target)); },
    'client/model/weapon/customEscalation.js': (target) => { publishAll(target, createCustomEscalationClasses(target)); },
    'client/model/weapon/customDevelopment.js': (target) => { publishAll(target, createCustomDevelopmentClasses(target)); },
    'client/model/weapon/customBSG.js': (target) => { publishAll(target, createCustomBSGClasses(target)); },
    'client/model/weapon/customTrek.js': (target) => { publishAll(target, createCustomTrekClasses(target)); },
    'client/model/weapon/customCW.js': (target) => { publishAll(target, createCustomCWClasses(target)); },
    // The phase strategies: the base is a constructor function the still-legacy DeploymentPhaseStrategy calls
    // (`PhaseStrategy.call`); each subclass builds its prototype from it while loading, so they take it from the target.
    'client/hangarShared.js': (target) => { target.HangarShared = createHangarShared(); },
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

/** Publish every global a flat legacy file defined, in its definition order. */
function publishAll(target: Window, globals: Record<string, unknown>): void {
    for (const name of Object.keys(globals)) (target as unknown as Record<string, unknown>)[name] = globals[name];
}

export function portedFileLoaders(): string[] {
    return Object.keys(fileLoaders);
}

/** Load the given ported files (one page's list from ported.json), in order. */
export function loadPortedFiles(files: readonly string[], target: Window = window): void {
    for (const file of files) {
        const load = fileLoaders[file];
        if (!load) throw new Error(`loadPortedFiles: no TS version of ${file}`);
        load(target);
    }
}
