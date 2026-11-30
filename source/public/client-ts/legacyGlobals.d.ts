/**
 * Globals that are still defined by the legacy client (source/public/client) and called into by
 * ported TS code. They're loosely typed on purpose until Phase 2 of TYPESCRIPT_CLIENT_PLAN.md
 * gives them real types. Search for `LegacyAny` to find what's left.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LegacyAny = any;

declare global {
    interface Window {
        /** client/Settings.js */
        Config: { HEX_SIZE: number; [setting: string]: LegacyAny };
        /** client/ships.js: ported (client-ts/ships.ts), with the ported movement, criticals, systems and power namespaces.
         *  Loosely typed until Phase 2 gives ships and systems real types. */
        shipManager: LegacyAny;
        /** client/model/system/baseSystems.js */
        /** client/model/system/baseSystems.js */
        AbbaiShieldProjector: LegacyAny;
        ShieldReinforcement: LegacyAny;
        /** client/emStorm.js (game page only) */
        emStorm: LegacyAny;
        /** client/nebula.js (game page only) */
        nebula: LegacyAny;
        /** Static ship blueprints, faction -> phpclass (game page only; not set on the lobby). */
        staticShips: LegacyAny;
        /** Line-of-sight ruler group, created on demand by mathlib.drawRuler. */
        LosSprite: LegacyAny;
        /** client/lib/three.shim.bundle.js */
        THREE: LegacyAny;
        /** jQuery 4 (client/lib/jquery-4.0.0.min.js), loaded synchronously before everything. */
        $: LegacyAny;
        jQuery: LegacyAny;
        /** client/UI/ShipTooltip.js */
        ShipTooltip: LegacyAny;
        /** client/UI/fleetList.js */
        fleetListManager: LegacyAny;
        /** client/assetManager.js (its own deferred script, outside the legacy bundle) */
        AssetManager: LegacyAny;
        /** Shared image-load queue, created on demand by webglSprite. */
        textureQueue: Array<() => void>;
        activeTextureLoads: number;
        /** client/UI/*.js: the UI namespace (shipMovement and friends) */
        UI: LegacyAny;
        /** client/model/ShipSystem/thruster.js: a system class, for instanceof */
        /** client/model/weapon/*.js: the Sensor Charge Transceiver class, when this build has it */
        SensorChargeTransceiver: LegacyAny;
        /** Still-legacy globals the ported phase strategies read at call time (UI menus, managers, panels). */
        _deploymentSprites: LegacyAny;
        fvFeatures: LegacyAny;
        ReplayUI: LegacyAny;
        SelectFromShips: LegacyAny;
        ShipMovementCallbacks: LegacyAny;
        ShipTooltipBallisticsMenu: LegacyAny;
        ShipTooltipFireMenu: LegacyAny;
        ShipTooltipInitialOrdersMenu: LegacyAny;
        ShipTooltipMenu: LegacyAny;
        ShipTooltipMovementMenu: LegacyAny;
        UIManager: LegacyAny;
        ajaxInterface: LegacyAny;
        infowindow: LegacyAny;
        /** client/moveLock.js */
        moveLock: LegacyAny;
        /** client/lobbyEnhancements.js (lobby only) */
        lobbyEnhancements: LegacyAny;
        /** the React ship window manager (UI bundle) */
        shipWindowManagerReact: LegacyAny;
        /** game.php inline data: the mine-sweep switch and the reload payload */
        fvLiveMineSweeping: LegacyAny;
        fvMineSweep: LegacyAny;
        fvSavedOrders: LegacyAny;
        /** client/savedFleets.js */
        savedFleets: LegacyAny;
        /** client/UI/shipTooltipFireMenu.js (window.X = function ...) */
        flightRegeneratesWhileDocked: LegacyAny;
        isLCVRailSystem: LegacyAny;
        flightFullRosterCount: LegacyAny;
        lcvRailLabel: LegacyAny;
        bayFreeBoxesForShips: LegacyAny;
        bayLaunchableShips: LegacyAny;
        bayOrderBoxes: LegacyAny;
        bayOrderClass: LegacyAny;
        bayQueuedDock: LegacyAny;
        bayShipBoxes: LegacyAny;
        bayShipOrderFor: LegacyAny;
        clearQueuedBayShipDock: LegacyAny;
        clearQueuedLcvDock: LegacyAny;
        findEligibleBayShipsForRecover: LegacyAny;
        findEligibleBaysForShipDock: LegacyAny;
        findEligibleCarriersForDock: LegacyAny;
        findEligibleFlightsForDocking: LegacyAny;
        findEligibleLCVRailsForDock: LegacyAny;
        findEligibleLCVsForRecover: LegacyAny;
        hangarUsedBoxesOnBay: LegacyAny;
        hasLaunchableBayShip: LegacyAny;
        lcvQueuedDockRail: LegacyAny;
        lcvRailLaunchable: LegacyAny;
        lcvRemainingThrust: LegacyAny;
        /** client/buyHelp.js (lobby) */
        buyHelp: LegacyAny;
        /** client/UI/botPanel.js */
        botPanel: LegacyAny;
        /** client/UI/scenarioCard.js */
        scenarioCard: LegacyAny;
    }
}

export {};
