/**
 * Stands in for the legacy files that have a TS version (.claude/skills/ts-port/SKILL.md, incremental
 * swapping). For each ported file, its loader does what loading the legacy file did: publish the
 * same globals, and repeat any load-time side effects (e.g. gameOptions.js registering a jQuery
 * ready handler). Unported legacy code then keeps working unchanged.
 *
 * Each page loads exactly the files its legacy page loaded, listed in client-ts/ported.json in
 * the page's script order (load-time effects keep their relative order). Doing MORE is not
 * harmless: e.g. the lobby never loaded the hexagon classes, and savedOrders.js (loaded in the
 * lobby) checks `window.hexagon` to decide what to do.
 *
 * The loaders themselves are split by page so each page downloads only its own: publishShared.ts (both
 * pages), publishGame.ts and publishLobby.ts, imported by entry/game.ts and entry/lobby.ts. This module
 * keeps the window typings and the combined table (portedFileLoaders, loadPortedFiles) for the tests;
 * the built pages do not import it.
 */
import { gameOptions } from './gameOptions';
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
import type { HexagonSpriteClass } from './renderer/sprite/HexagonSprite';
import { createHexNumberSprite } from './renderer/sprite/HexNumberSprite';
import { createLineSprite } from './renderer/sprite/LineSprite';
import { createPlainSprite } from './renderer/sprite/PlainSprite';
import { createShipEWSprite } from './renderer/sprite/ShipEWSprite';
import { createShipIniOrderSprite } from './renderer/sprite/ShipIniOrderSprite';
import { createShipSelectedSprite } from './renderer/sprite/ShipSelectedSprite';
import { createTextSprite } from './renderer/sprite/TextSprite';
import type { WebglSpriteClass } from './renderer/sprite/webglSprite';
import { AnimationStrategy, applyReplayPlaybackRate } from './renderer/animationStrategy/AnimationStrategy';
import { IdleAnimationStrategy } from './renderer/animationStrategy/IdleAnimationStrategy';
import { createReplayAnimationStrategy } from './renderer/animationStrategy/ReplayAnimationStrategy';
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
import type { ExplosionConstructor } from './renderer/animationStrategy/animation/effects/Explosion';
import { ImpactSparksEffect } from './renderer/animationStrategy/animation/effects/ImpactSparksEffect';
import { createLaserEffect } from './renderer/animationStrategy/animation/effects/LaserEffect';
import { createMissileEffect } from './renderer/animationStrategy/animation/effects/MissileEffect';
import { ShipExplosion } from './renderer/animationStrategy/animation/effects/ShipExplosion';
import { createShipJumpPoint } from './renderer/animationStrategy/animation/effects/ShipJumpPoint';
import { createSystemDestroyedEffect } from './renderer/animationStrategy/animation/effects/SystemDestroyedEffect';
import { createTorpedoEffect } from './renderer/animationStrategy/animation/effects/TorpedoEffect';
import { HexRegion } from './renderer/HexRegion';
import { DeploymentIcon } from './renderer/icon/DeploymentIcon';
import type { FlightIconConstructor } from './renderer/icon/FlightIcon';
import { createHangarShared } from './hangarShared';
import type { DeploymentPhaseStrategyConstructor, DeploymentSprite } from './renderer/phaseStrategy/DeploymentPhaseStrategy';
import { createMineDeployment } from './renderer/phaseStrategy/MineDeployment';
import { createAutoDeploy } from './renderer/phaseStrategy/AutoDeploy';
import { createReinforcementEntry } from './renderer/phaseStrategy/ReinforcementEntry';
import { createDeploymentDock } from './renderer/phaseStrategy/DeploymentDock';
import type { PhaseStrategyConstructor } from './renderer/phaseStrategy/PhaseStrategy';
import type { WaitingPhaseStrategyConstructor } from './renderer/phaseStrategy/WaitingPhaseStrategy';
import type { InitialPhaseStrategyConstructor } from './renderer/phaseStrategy/InitialPhaseStrategy';
import type { MovementPhaseStrategyConstructor } from './renderer/phaseStrategy/MovementPhaseStrategy';
import type { PreFiringPhaseStrategyConstructor } from './renderer/phaseStrategy/PreFiringPhaseStrategy';
import type { FirePhaseStrategyConstructor } from './renderer/phaseStrategy/FirePhaseStrategy';
import type { ReplayPhaseStrategyConstructor } from './renderer/phaseStrategy/ReplayPhaseStrategy';
import type { BallisticIconContainerConstructor } from './renderer/icon/BallisticIconContainer';
import { createEWIconContainer } from './renderer/icon/EWIconContainer';
import type { ShipIconConstructor } from './renderer/icon/ShipIcon';
import { ShipIconContainer } from './renderer/icon/ShipIconContainer';
import { StarField } from './renderer/terrain/StarField';
import type { HexagonTexture } from './renderer/texture/HexagonTexture';
import { simultaneousMovementRule } from './gameRules/SimultaneousMovementRule';
import { damageManager } from './damage';
import { playerManager } from './player';
import { gameInfoManager } from './UI/gameInfo';
import type { Settings } from './Settings';
import { uiEvents } from './uiEventRelay';
import { webglHexGridRenderer } from './renderer/webglHexGridRenderer';
import { canvasHexGridRenderer } from './renderer/canvasHexGridRenderer';
import { webglScene } from './renderer/webglScene';
import type { WebglScrolling } from './renderer/webglScrolling';
import type { WebglZooming } from './renderer/webglZooming';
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
import { createAjaxInterface } from './ajaxInterface';
import type { ShipMovementCallbacksConstructor } from './ShipMovementCallbacks';
import { createMoveLock } from './moveLock';
import type { ShipMovementUI } from './UI/shipMovement';
import type { HexPickerConstructor } from './UI/SelectFromShips';
import { createInfowindow } from './UI/infowindow';
import type { ShipTooltipConstructor } from './UI/ShipTooltip';
import type { ShipTooltipMenuConstructor } from './UI/shipTooltipMenu';
import type { ShipTooltipMovementMenuConstructor } from './UI/shipTooltipMovementMenu';
import type { ShipTooltipInitialOrdersMenuConstructor } from './UI/shipTooltipInitialOrdersMenu';
import type { ShipTooltipFireMenuConstructor, HangarCapacity } from './UI/shipTooltipFireMenu';
import type { ShipTooltipBallisticsMenuConstructor } from './UI/ShipTooltipBallisticsMenu';
import { createFighterMissionPicker } from './UI/fighterMissionPicker';
import { createAnalystPicker } from './UI/analystPicker';
import { createElectricianPicker } from './UI/electricianPicker';
import { createLuckyPicker } from './UI/luckyPicker';
import { createWarLeaderPicker } from './UI/warLeaderPicker';
import { moveTooltipHTML } from './UI/moveTooltip';
import { createBotPanel, LOG_PANEL_H_KEY, LOG_PANEL_H_LARGE_KEY, LOG_PANEL_H_KEYS_RETIRED } from './UI/botPanel';
import type { ReplayUIConstructor } from './UI/replayUI';
import { getWindowDimensions, fvGetNavigationType, fvRefreshAfterRestore } from './windowevents';
import { createScenarioCard } from './UI/scenarioCard';
import { createSavedFleets } from './savedFleets';
import { createBuyHelp } from './buyHelp';
import { createMapPreview } from './UI/mapPreview';
import { createLobbyEnhancements } from './lobbyEnhancements';
import { createFleetListManager, pointCostForPhpclass, dockedCraftStashValue, integratedFighterCarrierAdjust, isFullyReabsorbedIntegratedFlight, activeFlightValue } from './UI/fleetList';
import { createDeclarations } from './declarations';
import { createFighterMissions } from './fighterMissions';
import { createBattleDamage } from './battleDamage';
import { createSystemEnhancements } from './systemEnhancements';
import { createMineSweep } from './mineSweep';
import { createCombatLog } from './combatLog';
import { createSavedOrders } from './savedOrders';
import type { GameData, SharedGameData } from './types/gamedata';
import { createOfficers } from './officers';
import { createWeaponManager, _showHitChanceTooltip, _hideHitChanceTooltip } from './weaponManager';
import { createShipMovement } from './movement';
import { cpdApplyShieldAdaptation, type Ship, type ShipConstructor } from './model/ship';
import type { ShipSystem, ShipSystemConstructor, FighterConstructor, WeaponConstructor } from './model/shipSystem';
import type { SystemFactory } from './model/systemFactory';
import { createEdfNetLinks } from './model/EdfNetLinks';
import { createBaseSystemsClasses } from './model/system/baseSystems';
import { createDefensiveClasses } from './model/system/defensive';
import { createLaserClasses } from './model/weapon/laser';
import { createParticleClasses } from './model/weapon/particle';
import { createMatterClasses } from './model/weapon/matter';
import { createPlasmaClasses } from './model/weapon/plasma';
import { createAntimatterClasses } from './model/weapon/antimatter';
import { createSpecialClasses } from './model/weapon/special';
import { createTorpedoClasses } from './model/weapon/torpedo';
import { createMissileClasses } from './model/weapon/missile';
import { createPulseClasses } from './model/weapon/pulse';
import { createElectromagneticClasses } from './model/weapon/electromagnetic';
import { createMolecularClasses } from './model/weapon/molecular';
import { createGraviticClasses } from './model/weapon/gravitic';
import type { BayShipOrder, DockedShipRecord } from './types/system';
import { gameLoaders } from './publishGame';
import { lobbyLoaders } from './publishLobby';
import { runLoaders, type FileLoaders } from './publishShared';

/** window.shipManager: ships.ts plus the namespaces the loader adds (types holes 18). */
export type ShipManager = ReturnType<typeof createShipManager> & {
    movement: ReturnType<typeof createShipMovement>;
    criticals: ReturnType<typeof createShipCriticals>;
    systems: ReturnType<typeof createShipSystems>;
    power: ReturnType<typeof createShipPower>;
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
        hangarBoxesPerCraftFromUnitSize: ReturnType<typeof createHangarShared>['boxesPerCraftFromUnitSize'];
        hangarBoxesPerCraftForEntry: ReturnType<typeof createHangarShared>['boxesPerCraftForEntry'];
        flightRegeneratesWhileDocked: (flight: Ship) => boolean;
        flightFullRosterCount: (flight: Ship) => number;
        hangarBoxesForQueuedCraft: (flightId: number | string | null | undefined, count: number | string | undefined) => number;
        hangarUsedBoxesOnBay: (ship: Ship, sys: ShipSystem, isCat: boolean) => number;
        findEligibleCarriersForDock: (flight: Ship) => { ship: Ship; hangars: HangarCapacity[]; totalCapacity: number; redlineExcess: number }[];
        findEligibleFlightsForDocking: (carrier: Ship) => { flight: Ship; hangars: HangarCapacity[]; combinedFit: boolean; redlineExcess: number }[];
        isLCVRailSystem: (sys: ShipSystem) => boolean;
        lcvRailFree: (carrier: Ship, rail: ShipSystem) => boolean;
        lcvRailLaunchable: (carrier: Ship, rail: ShipSystem) => boolean;
        hasLaunchableLCVRail: (carrier: Ship) => boolean;
        hasLaunchableFighterHangar: (carrier: Ship) => boolean;
        lcvRemainingThrust: (lcv: Ship) => number;
        findEligibleLCVRailsForDock: (lcv: Ship) => { ship: Ship; rails: ShipSystem[] }[];
        findEligibleLCVsForRecover: (carrier: Ship) => Ship[];
        lcvQueuedDockRail: (lcv: Ship | null | undefined) => { carrier: Ship; rail: ShipSystem } | null;
        clearQueuedLcvDock: (lcv: Ship | null | undefined) => void;
        lcvRailLabel: (carrier: Ship, rail: ShipSystem) => string;
        isDockingBaySystem: (sys: ShipSystem) => boolean;
        bayShipBoxes: (ship: Ship) => number;
        bayOrderBoxes: (order: BayShipOrder | undefined) => number;
        bayOrderClass: (order: BayShipOrder | undefined) => string;
        bayShipOrderFor: (ship: Ship, withThrust?: boolean) => BayShipOrder;
        bayShipClassThisTurn: (bay: ShipSystem, exceptShipId?: number | string | null) => string | null;
        bayShipRateLeft: (bay: ShipSystem, phpclass: string, exceptShipId?: number | string | null) => number;
        bayFreeBoxesForShips: (carrier: Ship, bay: ShipSystem, exceptShipId?: number | string | null) => number;
        bayCanTakeShipNow: (carrier: Ship, bay: ShipSystem, ship: Ship) => boolean;
        isShipDockableInSomeBay: (ship: Ship) => boolean;
        findEligibleBaysForShipDock: (ship: Ship) => { ship: Ship; bays: ShipSystem[] }[];
        findEligibleBayShipsForRecover: (carrier: Ship) => { ship: Ship; bay: ShipSystem }[];
        bayQueuedDock: (ship: Ship) => { carrier: Ship; bay: ShipSystem } | null;
        clearQueuedBayShipDock: (ship: Ship) => void;
        bayLaunchableShips: (carrier: Ship, bay: ShipSystem) => DockedShipRecord[];
        hasLaunchableBayShip: (carrier: Ship) => boolean;
        // baseSystems.js (batch 27), read by the Initial Orders menu.
        ElintScanner: ReturnType<typeof createBaseSystemsClasses>['ElintScanner'];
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
        Shield: ReturnType<typeof createDefensiveClasses>['Shield'];
        ThoughtShield: ReturnType<typeof createDefensiveClasses>['ThoughtShield'];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hpcSelfInterceptQueue: any[];
        hpcSelfInterceptTimer: number | null;
        Pulse: ReturnType<typeof createPulseClasses>['Pulse'];
        Particle: ReturnType<typeof createParticleClasses>['Particle'];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        Ammo: any;
        AntimatterWeapon: ReturnType<typeof createAntimatterClasses>['AntimatterWeapon'];
        Electromagnetic: ReturnType<typeof createElectromagneticClasses>['Electromagnetic'];
        FighterMissileRack: ReturnType<typeof createMissileClasses>['FighterMissileRack'];
        Gravitic: ReturnType<typeof createGraviticClasses>['Gravitic'];
        Laser: ReturnType<typeof createLaserClasses>['Laser'];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        VorlonLightningCombination: any;
        Matter: ReturnType<typeof createMatterClasses>['Matter'];
        Molecular: ReturnType<typeof createMolecularClasses>['Molecular'];
        MolecularSlicerBeamL: ReturnType<typeof createMolecularClasses>['MolecularSlicerBeamL'];
        Plasma: ReturnType<typeof createPlasmaClasses>['Plasma'];
        Torpedo: ReturnType<typeof createTorpedoClasses>['Torpedo'];
        ThirdspaceShield: ReturnType<typeof createDefensiveClasses>['ThirdspaceShield'];
        Engine: ReturnType<typeof createBaseSystemsClasses>['Engine'];
        Scanner: ReturnType<typeof createBaseSystemsClasses>['Scanner'];
        CnC: ReturnType<typeof createBaseSystemsClasses>['CnC'];
        Thruster: ReturnType<typeof createBaseSystemsClasses>['Thruster'];
        JumpEngine: ReturnType<typeof createBaseSystemsClasses>['JumpEngine'];
        ThirdspaceShieldGenerator: ReturnType<typeof createBaseSystemsClasses>['ThirdspaceShieldGenerator'];
        MissileLauncher: ReturnType<typeof createMissileClasses>['MissileLauncher'];
        GromeTargetingArray: ReturnType<typeof createSpecialClasses>['GromeTargetingArray'];
        AegisSensorPod: ReturnType<typeof createSpecialClasses>['AegisSensorPod'];
        SLICER_SET_DAMAGE_BLOCK: number;
        slicerSelfInterceptQueue: { ship: Ship; weapon: InstanceType<ReturnType<typeof createMolecularClasses>['MolecularSlicerBeamL']> }[];
        slicerSelfInterceptTimer: number | null;
        // window.Animation is the browser's Web Animations class in lib.dom; the legacy file
        // replaced it, and so does the loader below (see legacyAnimationTarget).
        ParticleEmitterContainer: ReturnType<typeof createParticleEmitterContainer>;
        BaseParticle: typeof BaseParticle;
        ParticleEmitter: ReturnType<typeof createParticleEmitter>;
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

/**
 * Globals of legacy files the TS client drops on purpose: still listed in ported.json, but their loaders
 * publish nothing (ported.test.ts).
 */
export const DROPPED_GLOBALS: readonly string[] = ['StarParticle', 'StarParticleEmitter'];
/** Their files (tests leave them out of both worlds: the legacy file would still load and build things). */
export const DROPPED_FILES: readonly string[] = ['client/renderer/animationStrategy/animation/StarParticle.js', 'client/renderer/animationStrategy/animation/StarParticleEmitter.js'];

/** Every page's loaders together (the tests load either page's list, or parts of them, through this). */
const fileLoaders: FileLoaders = { ...gameLoaders, ...lobbyLoaders };

export function portedFileLoaders(): string[] {
    return Object.keys(fileLoaders);
}

/** Load the given ported files (one page's list from ported.json), in order. */
export function loadPortedFiles(files: readonly string[], target: Window = window): void {
    runLoaders(fileLoaders, files, target);
}
