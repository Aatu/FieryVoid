/// <reference types="jquery" />
/**
 * Globals that are still defined by the legacy client (source/public/client) and called into by
 * ported TS code. They're loosely typed on purpose until Phase 2 of TYPESCRIPT_CLIENT_PLAN.md
 * gives them real types. Search for `LegacyAny` to find what's left.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LegacyAny = any;

declare global {
    interface Window {
        /** Stamped by the React UI's touchstart handlers (SystemIcon, ShipWindow); read by SystemCard and the ghost-mouse shields. */
        lastTouchActiveTime?: number;
        /** Set by hand in the console: logs ShipWindow's drag/resize presses. */
        FV_DRAG_DEBUG?: boolean;
        /** client/Settings.js */
        Config: { HEX_SIZE: number; [setting: string]: LegacyAny };
        /** client/ships.js: ported (client-ts/ships.ts), with the ported movement, criticals, systems and power namespaces.
         *  Loosely typed until Phase 2 gives ships and systems real types. */
        shipManager: LegacyAny;
        /** client/model/system/baseSystems.js */
        /** client/model/system/baseSystems.js */
        AbbaiShieldProjector: LegacyAny;
        ShieldReinforcement: LegacyAny;
        /** Static ship blueprints, faction -> phpclass (game page only; not set on the lobby). */
        staticShips: LegacyAny;
        /** Line-of-sight ruler group, created on demand by mathlib.drawRuler. */
        LosSprite: LegacyAny;
        /** client/lib/three.shim.bundle.js */
        THREE: LegacyAny;
        /** jQuery 4 (client/lib/jquery-4.0.0.min.js), loaded synchronously before everything. */
        $: JQueryStatic;
        jQuery: JQueryStatic;
        /** client/UI/ShipTooltip.js */
        /** client/UI/fleetList.js */
        /** client/assetManager.js (its own deferred script, outside the legacy bundle) */
        AssetManager: LegacyAny;
        /** Shared image-load queue, created on demand by webglSprite. */
        textureQueue: Array<() => void>;
        activeTextureLoads: number;
        /** client/UI/*.js: the UI namespace (shipMovement and friends) */
        /** client/model/ShipSystem/thruster.js: a system class, for instanceof */
        /** client/model/weapon/*.js: the Sensor Charge Transceiver class, when this build has it */
        SensorChargeTransceiver: LegacyAny;
        /** Still-legacy globals the ported phase strategies read at call time (UI menus, managers, panels). */
        _deploymentSprites: LegacyAny;
        fvFeatures: LegacyAny;
        UIManager: LegacyAny;
        /** client/moveLock.js */
        /** the React ship window manager (UI bundle) */
        shipWindowManagerReact: LegacyAny;
        /** game.php inline data: the mine-sweep switch and the reload payload */
        fvLiveMineSweeping: LegacyAny;
        fvMineSweep: LegacyAny;
        fvSavedOrders: LegacyAny;
    }
}

export {};

// Legacy parses fields that are always numbers (`parseInt(ship.slot)`, `parseFloat(ship.pointCost)`), defensively;
// JS converts the number to a string and back. Allow it here rather than casting at every call site.
// TYPE-ODDITY: parseInt/parseFloat on number fields (types track, session 2).
// Also jQuery's `.val()` (`string | number | string[] | undefined` in @types/jquery): legacy parses it as it comes
// (`parseInt($input.val())`); an input's value is a string, a multi-select's a string array (parseInt stringifies it).
declare global {
    function parseInt(value: number | string | string[] | null | undefined, radix?: number): number;
    function parseFloat(value: number | string | null | undefined): number;
}

// jQuery 4 (@types/jquery 4, types track session 29). Legacy calls the types reject but jQuery handles:
// TYPE-ODDITY: `.html(number)` (flight sizes, missile counts, lobby points): jQuery appends the number as a text
// node (domManip's buildFragment turns a non-object into `createTextNode`), the same text `.html(String(n))` gives.
// TYPE-ODDITY: `.append(a, cond ? b : null)`: jQuery skips a null argument (domManip keeps `elem || elem === 0`).
// TYPE-ODDITY: `.has($(this))`: jQuery's `has()` takes any jQuery set too (it runs `jQuery(target, this)`).
// TYPE-ODDITY: `$(el)` with `el` possibly null (`document.activeElement`, a lookup's `[0] || null`): an empty set.
declare global {
    interface JQuery<TElement = HTMLElement> {
        html(htmlString: number): this;
        append(...contents: Array<JQuery.htmlString | JQuery.TypeOrArray<JQuery.Node | JQuery<JQuery.Node>> | null>): this;
        has(contained: JQuery<any>): this; // eslint-disable-line @typescript-eslint/no-explicit-any
    }
    interface JQueryStatic {
        <T extends Element>(element: T | null): JQuery<T>;
    }
}
