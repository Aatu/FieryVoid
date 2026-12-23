/// <reference types="jquery" />
/**
 * Globals that are still defined by the legacy client (source/public/client) and called into by
 * ported TS code. They're loosely typed on purpose until Phase 2 of .claude/skills/ts-port/SKILL.md
 * gives them real types. Search for `LegacyAny` to find what's left.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LegacyAny = any;

/** The `three` symbols client-ts/threeGlobal.ts puts on window.THREE (keep in step with its list). */
type ThreeShimSymbol =
    | 'Color' | 'Vector2' | 'Vector3' | 'Matrix4' | 'Plane' | 'Triangle'
    | 'Object3D' | 'Group' | 'Scene' | 'Mesh' | 'Line' | 'LineSegments' | 'Sprite' | 'Points'
    | 'OrthographicCamera'
    | 'WebGLRenderer'
    | 'BufferGeometry' | 'PlaneGeometry' | 'ShapeGeometry' | 'CircleGeometry' | 'InstancedBufferGeometry'
    | 'BufferAttribute' | 'Float32BufferAttribute' | 'InterleavedBufferAttribute'
    | 'Shape' | 'Path' | 'CubicBezierCurve' | 'QuadraticBezierCurve'
    | 'Material' | 'MeshBasicMaterial' | 'LineBasicMaterial' | 'ShaderMaterial' | 'RawShaderMaterial' | 'SpriteMaterial'
    | 'Texture' | 'DataTexture' | 'CanvasTexture' | 'TextureLoader' | 'ImageBitmapLoader'
    | 'ArrowHelper' | 'PlaneHelper'
    | 'AmbientLight' | 'Raycaster' | 'MathUtils'
    | 'NormalBlending' | 'AdditiveBlending' | 'SubtractiveBlending' | 'MultiplyBlending'
    | 'DoubleSide' | 'RepeatWrapping' | 'LinearFilter' | 'NearestFilter' | 'LinearMipmapLinearFilter'
    | 'SRGBColorSpace' | 'DynamicDrawUsage'
    | 'AlwaysStencilFunc' | 'EqualStencilFunc' | 'ReplaceStencilOp';
/** window.THREE: a plain mutable object, plus FV's own AdditiveAlphaBlending (= 4, not a three export; the particle emitters reassign it). */
type ThreeShim = Pick<typeof import('three'), ThreeShimSymbol> & { AdditiveAlphaBlending: number };

declare global {
    interface Window {
        /** Stamped by the React UI's touchstart handlers (SystemIcon, ShipWindow); read by SystemCard and the ghost-mouse shields. */
        lastTouchActiveTime?: number;
        /** Set by hand in the console: logs ShipWindow's drag/resize presses. */
        FV_DRAG_DEBUG?: boolean;
        /** client/Settings.js */
        Config: { HEX_SIZE: number; [setting: string]: LegacyAny };
        /** client/model/system/baseSystems.js */
        /** client/model/system/baseSystems.js */
        AbbaiShieldProjector: ReturnType<typeof import('./model/weapon/supportWeapons').createSupportWeaponsClasses>['AbbaiShieldProjector'];
        ShieldReinforcement: ReturnType<typeof import('./model/weapon/supportWeapons').createSupportWeaponsClasses>['ShieldReinforcement'];
        /** Ship variant data (model/shipVariants.ts): written by gamelobby.php and game.php. */
        variantBlueprints?: import('./model/shipVariants').VariantBlueprints;
        /** Static ship blueprints, faction -> phpclass (game page only; not set on the lobby). A ship variant's
            under `phpclass#versionId` (model/shipVariants.ts blueprintKey). */
        staticShips: Record<string, Record<string, import('./model/ship').ShipBlueprint>>;
        /** Line-of-sight ruler group, created on demand by mathlib.drawRuler. */
        LosSprite: LegacyAny;
        /** client-ts/threeGlobal.ts (latest three): only the symbols it installs, so one it lacks is a type error. */
        THREE: ThreeShim;
        /** threeWebgl1.ts: no WebGL 2, so window.THREE is three r162 (WebGL 1) and the 3D view is off. */
        fvWebgl1?: boolean;
        /** jQuery 4 (client/lib/jquery-4.0.0.min.js), loaded synchronously before everything. */
        $: JQueryStatic;
        jQuery: JQueryStatic;
        /** client/UI/ShipTooltip.js */
        /** client/UI/fleetList.js */
        /** client/assetManager.js (its own deferred script, outside the legacy bundle) */
        AssetManager: {
            // only what the client calls (the tests stub just this)
            /** Returns a missing (non-string) path unchanged. */
            getSmartImagePath(path: string): string;
            getSmartImagePath(path: string | undefined): string | undefined;
        };
        /** Shared image-load queue, created on demand by webglSprite. */
        textureQueue: Array<() => void>;
        activeTextureLoads: number;
        /** client/UI/*.js: the UI namespace (shipMovement and friends) */
        /** client/model/ShipSystem/thruster.js: a system class, for instanceof */
        /** client/model/weapon/*.js: the Sensor Charge Transceiver class, when this build has it */
        SensorChargeTransceiver: ReturnType<typeof import('./model/weapon/special').createSpecialClasses>['SensorChargeTransceiver'];
        /** Still-legacy globals the ported phase strategies read at call time (UI menus, managers, panels). */
        _deploymentSprites: import('./renderer/phaseStrategy/DeploymentPhaseStrategy').DeploymentSprite[] | null; // set while the Deployment phase is active
        fvFeatures: LegacyAny;
        /** client/UI/reactJs/UI.js: the React UI class (a fresh instance per call site) */
        UIManager: typeof import('./UI/reactJs/UI').UIManager;
        /** client/moveLock.js */
        /** the React ship window manager (UI bundle) */
        shipWindowManagerReact: InstanceType<typeof import('./renderer/shipWindowManager').ShipWindowManager>;
        /** game.php inline data: the mine-sweep switch and the reload payload */
        fvLiveMineSweeping: LegacyAny;
        fvMineSweep: LegacyAny;
        fvSavedOrders: LegacyAny;
    }

    /**
     * What a bare identifier in a legacy script can resolve to: every `Window` global, plus the names below,
     * which legacy reads bare although no script defines them (legacyCompat.ts `legacyBareGlobal`).
     */
    interface LegacyBareGlobals extends Window {
        /** game.php's `<div id="backDiv">` / `<div id="iniGui">`: the browser's named access to an element by id. */
        backDiv: HTMLElement;
        iniGui: HTMLElement;
        // No page defines these: the read always throws a ReferenceError (dead or broken legacy code, all on
        // TYPESCRIPT_CLIENT_REFACTOR.md). `never` where the value is only passed on or tested; `LegacyAny` where
        // legacy calls it or reads a property (`never` has neither).
        /** particle/plasma/pulse/molecular/special `doMultipleFireOrders`: copied `weapon`/`ship` (meant `this`/`shooter`). */
        weapon: never;
        ship: never;
        /** movement.adjustTurnDelay (callers commented out). */
        last: never;
        /** graphics.showCanvas (never called). */
        canvasid: never;
        clearCanvas: LegacyAny;
        /** the pre-WebGL hex grid (ships.getShipPositionForDrawing, canvasHexGridRenderer). */
        hexgrid: LegacyAny;
        /** ew.showAllEnemyEW / showAllFriendlyEW. */
        drawEntities: LegacyAny;
        /** weaponManager: the old ballistics list. */
        ballistics: LegacyAny;
        /** SuperHeavyFighter's constructor (no such parameter). */
        staticFighter: LegacyAny;
        /** UI.shipMovement.eventmask (cancelEvent is local to initMoveUI). */
        cancelEvent: LegacyAny;
        /** HexNumberSprite's text path (commented out in legacy). */
        createTextureWithText: LegacyAny;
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

// The confirm dialogs (UI/confirm.ts) REPLACE the browser's `window.confirm` on game.php and gamelobby.php (legacy
// does the same; publish.ts assigns createConfirm()'s object). lib.dom declares `confirm` as a function (and
// Window.confirm as a method, which an interface merge cannot retype), so the dialog methods are merged onto the
// global function as a namespace: bare `confirm.error(...)` is checked against the dialog's own signature.
// Only the methods called through the bare global are listed; `window.confirm` reads (mostly confirm.ts' own
// self-references) still go through a cast, or `as typeof confirm` where one is needed (types holes 5).
// TYPE-ODDITY: `confirm` is a function in the types and a plain object at run time (the namespace members are real).
declare global {
    namespace confirm {
        const error: ConfirmDialogs['error'];
        const exception: ConfirmDialogs['exception'];
        const fleetNotice: ConfirmDialogs['fleetNotice'];
        const warning: ConfirmDialogs['warning'];
        const confirm: ConfirmDialogs['confirm'];
        const askForMultipleValues: ConfirmDialogs['askForMultipleValues'];
        const hyperplasmaIntercept: ConfirmDialogs['hyperplasmaIntercept'];
        const hBlasterTransferList: ConfirmDialogs['hBlasterTransferList'];
        const confirmWithOptions: ConfirmDialogs['confirmWithOptions'];
        const confirmOrSurrender: ConfirmDialogs['confirmOrSurrender'];
        const shadowFighterBomb: ConfirmDialogs['shadowFighterBomb'];
        const fleetDialogShell: ConfirmDialogs['fleetDialogShell'];
        const defaultShipName: ConfirmDialogs['defaultShipName']; // gamelobby.ts buyComposedUnit (Pick Random Fleet)
        const hangarDeployDock: ConfirmDialogs['hangarDeployDock'];
        const hangarDeployDockCarrierPicker: ConfirmDialogs['hangarDeployDockCarrierPicker'];
        const lcvDeployDockCarrierPicker: ConfirmDialogs['lcvDeployDockCarrierPicker'];
        const bayShipDeployDockCarrierPicker: ConfirmDialogs['bayShipDeployDockCarrierPicker'];
        const lcvLaunch: ConfirmDialogs['lcvLaunch'];
        const hangarLaunch: ConfirmDialogs['hangarLaunch'];
        const lcvDock: ConfirmDialogs['lcvDock'];
        const bayShipDock: ConfirmDialogs['bayShipDock'];
        const hangarDock: ConfirmDialogs['hangarDock'];
        const hangarRecover: ConfirmDialogs['hangarRecover'];
        const buySectionOf: ConfirmDialogs['buySectionOf'];
        const enhRowCost: ConfirmDialogs['enhRowCost'];
        const fleetNoticeHtml: ConfirmDialogs['fleetNoticeHtml'];
        const showBuyBulk: ConfirmDialogs['showBuyBulk'];
        const showLoadFleet: ConfirmDialogs['showLoadFleet'];
        const showShipBuy: ConfirmDialogs['showShipBuy'];
        const showShipEdit: ConfirmDialogs['showShipEdit'];
        const showSaveFleet: ConfirmDialogs['showSaveFleet'];
    }
}
type ConfirmDialogs = ReturnType<typeof import('./UI/confirm').createConfirm>;
