/**
 * The file loaders of client-ts/publish.ts that both pages run (files in both lists of ported.json), split
 * off so each page's entry pulls in only its own loaders' code: the game's (publishGame.ts) and the lobby's
 * (publishLobby.ts) go into their own chunks, and these into a chunk both share.
 */
import { mathlib } from './mathlib';
import { Animation } from './renderer/animationStrategy/animation/Animation';
import { createHangarShared } from './hangarShared';
import { damageManager } from './damage';
import { playerManager } from './player';
import { gameInfoManager } from './UI/gameInfo';
import { createConfirm } from './UI/confirm';
import { uiEvents } from './uiEventRelay';
import { ShipWindowManager } from './renderer/shipWindowManager';
import { createShipManager } from './ships';
import { createShipCriticals } from './criticals';
import { createShipSystems } from './systems';
import { createShipPower } from './power';
import { createAjaxInterface, registerAjaxInterfaceBootstrap } from './ajaxInterface';
import { runDocViewer } from './UI/docViewer';
import { createScenarioCard } from './UI/scenarioCard';
import { createSavedFleets, registerSavedFleetsBootstrap } from './savedFleets';
import {
    createFleetListManager, registerFleetListBootstrap, pointCostForPhpclass, dockedCraftStashValue,
    integratedFighterCarrierAdjust, isFullyReabsorbedIntegratedFlight, activeFlightValue
} from './UI/fleetList';
import { createBattleDamage } from './battleDamage';
import { createSystemEnhancements } from './systemEnhancements';
import { createOfficers } from './officers';
import { createShipMovement } from './movement';
import { createShip, cpdApplyShieldAdaptation } from './model/ship';
import { createShipSystemClasses } from './model/shipSystem';
import { createSystemFactory } from './model/systemFactory';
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
import type { ShipManager } from './publish';

/** window.Animation as the legacy code sees it: FV's Animation, not the browser's. */
export function legacyAnimationTarget(target: Window): { Animation: typeof Animation } {
    return target as unknown as { Animation: typeof Animation };
}

// Same as the legacy files' `if (typeof window.hexagon === 'undefined') window.hexagon = {};`
export function ensureHexagon(target: Window): Window['hexagon'] {
    if (typeof target.hexagon === 'undefined') target.hexagon = {} as Window['hexagon'];
    return target.hexagon;
}

/** Publish every global a flat legacy file defined, in its definition order. */
export function publishAll(target: Window, globals: Record<string, unknown>): void {
    for (const name of Object.keys(globals)) (target as unknown as Record<string, unknown>)[name] = globals[name];
}

/** What loading one ported legacy file did, keyed by its path in the old game.php / gamelobby.php. */
export type FileLoaders = Record<string, (target: Window) => void>;

/** Run the given ported files' loaders (one page's list from ported.json), in order. */
export function runLoaders(loaders: FileLoaders, files: readonly string[], target: Window): void {
    for (const file of files) {
        const load = loaders[file];
        if (!load) throw new Error(`loadPortedFiles: no TS version of ${file}`);
        load(target);
    }
}

export const sharedLoaders: FileLoaders = {
    'client/uiEventRelay.js': (target) => { target.uiEvents = uiEvents; },
    'client/renderer/shipWindowManager.js': (target) => { target.ShipWindowManager = ShipWindowManager; },
    'client/mathlib.js': (target) => { target.mathlib = mathlib; },
    'client/ajaxInterface.js': (target) => {
        target.ajaxInterface = createAjaxInterface();
        registerAjaxInterfaceBootstrap();
    },
    'client/damage.js': (target) => { target.damageManager = damageManager; },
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
    // Game and lobby (batch 45). docViewer.js was one IIFE called with (window, document): run as is, it returns
    // early if fvDocs exists, publishes window.fvDocs and runs its init now or at DOMContentLoaded.
    // savedFleets.js also registered a jQuery ready handler (game.php's Save Fleet panel).
    'client/UI/scenarioCard.js': (target) => { target.scenarioCard = createScenarioCard(); },
    'client/savedFleets.js': (target) => {
        target.savedFleets = createSavedFleets();
        registerSavedFleetsBootstrap();
    },
    'client/UI/docViewer.js': (target) => { runDocViewer(target, document); },
    'client/power.js': (target) => { target.shipManager.power = createShipPower(); },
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
};
