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
        /** client/model/shipSystem.js */
        Fighter: LegacyAny;
        /** client/model/system/baseSystems.js */
        Scanner: LegacyAny;
        ThirdspaceShieldGenerator: LegacyAny;
        /** client/fighterMissions.js */
        fighterMissions: LegacyAny;
        /** client/model/system/defensive.js */
        ThoughtShield: LegacyAny;
        Shield: LegacyAny;
        /** client/nebula.js (game page only) */
        nebula: LegacyAny;
        /** Static ship blueprints, faction -> phpclass (game page only; not set on the lobby). */
        staticShips: LegacyAny;
        /** client/gamedata.js */
        gamedata: LegacyAny;
        /** Line-of-sight ruler group, created on demand by mathlib.drawRuler. */
        LosSprite: LegacyAny;
        /** client/lib/three.shim.bundle.js */
        THREE: LegacyAny;
        /** jQuery 4 (client/lib/jquery-4.0.0.min.js), loaded synchronously before everything. */
        $: LegacyAny;
        jQuery: LegacyAny;
        /** client/UI/ShipTooltip.js */
        ShipTooltip: LegacyAny;
        /** client/ew.js */
        ew: LegacyAny;
        /** client/weaponManager.js */
        weaponManager: LegacyAny;
        /** client/combatLog.js */
        combatLog: LegacyAny;
        /** client/UI/fleetList.js */
        fleetListManager: LegacyAny;
        /** client/assetManager.js (its own deferred script, outside the legacy bundle) */
        AssetManager: LegacyAny;
        /** Shared image-load queue, created on demand by webglSprite. */
        textureQueue: Array<() => void>;
        activeTextureLoads: number;
        /** client/UI/*.js: the UI namespace (shipMovement and friends) */
        UI: LegacyAny;
        /** client/model/weapon.js and client/model/ShipSystem/thruster.js: system classes, for instanceof */
        Weapon: LegacyAny;
        Thruster: LegacyAny;
        /** client/model/weapon/*.js: the Sensor Charge Transceiver class, when this build has it */
        SensorChargeTransceiver: LegacyAny;
        /** Still-legacy globals the ported phase strategies read at call time (UI menus, managers, panels). */
        _deploymentSprites: LegacyAny;
        fvFeatures: LegacyAny;
        CnC: LegacyAny;
        EdfNetLinks: LegacyAny;
        JumpEngine: LegacyAny;
        ReplayUI: LegacyAny;
        SelectFromShips: LegacyAny;
        Ship: LegacyAny;
        ShipMovementCallbacks: LegacyAny;
        ShipTooltipBallisticsMenu: LegacyAny;
        ShipTooltipFireMenu: LegacyAny;
        ShipTooltipInitialOrdersMenu: LegacyAny;
        ShipTooltipMenu: LegacyAny;
        ShipTooltipMovementMenu: LegacyAny;
        UIManager: LegacyAny;
        ajaxInterface: LegacyAny;
        infowindow: LegacyAny;
        mineSweep: LegacyAny;
        /** client/savedOrders.js */
        savedOrders: LegacyAny;
        /** client/moveLock.js */
        moveLock: LegacyAny;
        officers: LegacyAny;
    }
}

export {};
