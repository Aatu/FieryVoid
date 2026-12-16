// Port of client/renderer/webglScene.js (published as window.webglScene, a singleton). Owns the
// THREE scene, camera and renderer, the render loop with its idle gating, camera scrolling and
// zooming, and turns mouse, touch and key input into the PhaseDirector's events. The legacy file
// also installed the window.uiEvents handler after its IIFE: see installWebglSceneUiEventHandler.
// THREE, jQuery, Settings, StarField and mathlib are read from window at call time.
import { assignDrawOrder } from './drawOrder';
import { DustCloud3D } from './dust3D';
import { GATE_FRAME_MS } from './gate3D';
import { JumpVortexCones } from './jumpVortex3D';
import { CameraRig3D } from './cameraRig3D';
import { twoFingerMove, type FingerPair } from './touchGesture';
import { ROTATE_KEYS, TOUCH_TILT_PER_PIXEL, ZOOM_MAX, ZOOM_MIN, dragTurn, wheelZoomTarget, zoomGlide } from './cameraInput3D';
import { ShipModels3D, shadowRadius, type ModelledIcon } from './shipModels3D';
import { legacyPrototype } from '../legacyCompat';
import type { Point } from '../types/geometry';
import type { ShipIcon } from './icon/ShipIcon';
import type { Ship } from '../model/ship';
import { replaySettings } from './replaySettings';
import type { GameData } from '../types/gamedata';
import type { BoardPayload } from '../types/events';
import type { OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { Offset } from '../model/hexagon/Offset';
import type { CoordinateConverter } from '../lib/coordinateConverter';
import type { KeyBinding } from '../Settings';
import type { phaseDirector } from './PhaseDirector';
import type { webglHexGridRenderer } from './webglHexGridRenderer';
import { backgroundOpacity, type StarField } from './terrain/StarField';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** getPositionObject's result: BoardPayload, whose hex is set only when a third argument is passed. */
type PositionObject = Omit<BoardPayload, 'hex'> & { hex?: Offset };

/** What the drag handler gets: mouseDown's press (with capture), drag's moves, and the release. */
interface DragPayload {
    start?: PositionObject | null;
    previous?: PositionObject | null;
    current?: PositionObject;
    delta?: PositionObject;
    ctrlKey?: boolean;
    altKey?: boolean;
    shiftKey?: boolean;
    metaKey?: boolean;
    capture?: (handler: DragHandler) => void;
    stopped?: boolean;
    release?: boolean;
}
type DragHandler = (payload: DragPayload) => void;
type JqHandler = (event: JQuery.TriggeredEvent) => void;

/** The jQuery mouse or touch event the board handlers read (touch events carry originalEvent.touches). */
interface BoardInputEvent {
    originalEvent: { touches?: TouchList };
    pageX: number;
    pageY: number;
    button: number;
    type: string;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
    stopPropagation(): void;
    preventDefault(): void;
}
/** touchstart / touchmove / touchend: originalEvent.touches is read without a check. */
interface BoardTouchEvent extends BoardInputEvent {
    originalEvent: { touches: TouchList };
}
/** keydown / keyup on window: Settings.matchEvent reads the key fields. */
interface BoardKeyEvent extends Partial<KeyBinding> {
    target: HTMLElement | null; // TYPE-ODDITY: the document or body when nothing has focus (no tagName: handled)
    preventDefault(): void;
}
/** click's long-press override (touchstart passes { shiftKey: true }). */
interface ModifierOverride {
    ctrlKey?: boolean;
    altKey?: boolean;
    shiftKey?: boolean;
    metaKey?: boolean;
}

export { ZOOM_MAX, ZOOM_MIN };

/** 3D view (step 2a): the board's z is pressed to this scale, so z only orders (renderer/drawOrder.ts). */
const BOARD_Z_SCALE_3D = 1e-3;
/** 3D camera keys (keyCode, no modifiers): V toggles 2D/3D, arrows rotate and tilt. */
const KEY_TOGGLE_3D = 86;

/** 3D view: time between frames while a model part spins (ms; about 30 frames a second, enough for a slow turn). */
export const SPIN_FRAME_MS = 33;

export class webglScene {
    declare scene: Scene;
    declare camera: OrthographicCamera & { setPosition?: Vector3 }; // TYPE-ODDITY: init sets setPosition, which nothing reads (the camera stays at z 0)
    declare hexGridRenderer: webglHexGridRenderer;
    declare phaseDirector: phaseDirector;
    // TYPE-ODDITY: mouseDown and click pass fromGameToHex a second argument (true) it doesn't take.
    declare coordinateConverter: CoordinateConverter & { fromGameToHex(gameCoordinates: Point, extra?: boolean): Offset };
    declare starField: StarField;
    declare width: number;
    declare height: number;
    declare element: JQuery;
    declare initialized: boolean;
    declare zoom: number;
    declare zoomTarget: number;
    declare draggingStartPosition: PositionObject | null;
    declare lastDraggingPosition: PositionObject | null;
    declare dragging: DragHandler | false;
    declare draggingDistanceTreshold: number;
    declare distanceDragged: number;
    declare lastPinchDistance: number | null;
    // 3D view (step 2a). Not set in the constructor - they appear on the first toggle - so the
    // instance keeps legacy's shape until then (renderercore.compare.test.ts).
    /** True while the 3D view is on. */
    declare view3D?: boolean;
    /** The 3D camera; its target follows this.camera.position, its zoom this.zoom. */
    declare rig3D?: CameraRig3D;
    /** 3D view: the two fingers' last positions during a two-finger gesture (twist turns, a joint slide tilts). */
    declare lastFingers?: FingerPair | null;
    /** 3D view: the ships' 3D models (renderer/shipModels3D.ts), shown instead of their images in 3D. */
    declare shipModels?: ShipModels3D;
    /** Whether the OEW lines were last placed for the 3D view (placeEWLines). */
    declare ewLines3D?: boolean;
    declare lastTouchMove: BoardTouchEvent | null;
    declare framesToRender: number;
    /** 3D view: the dust zone as a drifting cloud (dust3D.ts), in a game with one; null once found to have none. */
    declare dust3D?: DustCloud3D | null;
    /** 3D view: when the last frame was drawn for a spinning model part (SPIN_FRAME_MS). */
    declare lastSpinFrame?: number;
    /** The jump vortices as burning cones (jumpVortex3D.ts), made on the first frame. */
    declare jumpCones?: JumpVortexCones;
    declare renderBurst: number;
    // Set outside the constructor.
    declare renderer: WebGLRenderer;
    declare longPressFired: boolean;
    declare longPressTimer: ReturnType<typeof setTimeout> | null; // TYPE-ODDITY: clearTimeout gets the null too (a no-op)
    declare longPressStartPos: { x: number; y: number };
    declare lastPositionClicked: Offset;
    declare zoominprogress: boolean;

    constructor() {
        this.scene = null as unknown as Scene; // TYPE-ODDITY: these are null until init() sets them
        this.camera = null as unknown as webglScene['camera'];
        this.hexGridRenderer = null as unknown as webglHexGridRenderer;
        this.phaseDirector = null as unknown as phaseDirector; // render() checks it before init
        this.coordinateConverter = null as unknown as webglScene['coordinateConverter'];
        this.starField = null as unknown as StarField; // onWindowResize checks it
        this.width = null as unknown as number;
        this.height = null as unknown as number;

        this.element = null as unknown as JQuery;

        this.initialized = false;

        this.zoom = 1;
        this.zoomTarget = this.zoom;

        this.draggingStartPosition = null;
        this.lastDraggingPosition = null;
        this.dragging = false;
        this.draggingDistanceTreshold = 20;
        this.distanceDragged = 0;

        this.lastPinchDistance = null;
        this.lastTouchMove = null;

        // Idle render-loop gating. The rAF loop runs forever, but a full scene
        // render (phaseDirector + WebGL draw) only happens while there is work:
        // playing animations, an in-progress zoom, or a recent input/gamedata
        // event. `framesToRender` is a small budget refilled by requestRender();
        // it draws a short burst per event so scene mutations that land a tick
        // after the event (hover tooltips, EW lines) still get painted. When the
        // budget hits 0 and nothing is animating, frames become near-free.
        this.framesToRender = 0;
        this.renderBurst = 4;
    }

    init(canvasId: string, element: JQuery, hexGridRenderer: webglHexGridRenderer, animationTimeline: phaseDirector, gamedata: GameData, coordinateConverter: webglScene['coordinateConverter']): void {
        const THREE = window.THREE;
        const jQuery = window.jQuery;
        this.element = element;
        this.hexGridRenderer = hexGridRenderer;
        this.phaseDirector = animationTimeline;
        this.coordinateConverter = coordinateConverter;

        this.scene = new THREE.Scene();

        this.width = jQuery('#pagecontainer').width() as number; // #pagecontainer is always on the game page
        this.height = jQuery('#pagecontainer').height() as number;
        this.coordinateConverter.init(this.width, this.height);
        this.phaseDirector.init(this.coordinateConverter, this.scene);

        this.camera = new THREE.OrthographicCamera(this.zoom * this.width / -2, this.zoom * this.width / 2, this.zoom * this.height / 2, this.zoom * this.height / -2, -1000, 1000);

        this.camera.setPosition = new THREE.Vector3(0, 0, 500);
        this.coordinateConverter.setCamera(this.camera); // game <-> viewport through the camera (3D view step 1a)

        // Optional sub-step timing for the load-perf breakdown (?perf in the URL).
        // Fully gated on ?perf — with no ?perf, _step is a no-op and nothing is timed.
        const _perf = (window.location.search.toLowerCase().indexOf('perf') !== -1);
        const _now = (window.performance && performance.now) ? function () { return performance.now(); } : function () { return Date.now(); };
        let _p = _perf ? _now() : 0;
        const _step = _perf
            ? function (label: string) { const n = _now(); console.log('[FV load]     init/' + label + ': ' + (n - _p).toFixed(1) + ' ms'); _p = n; }
            : function (_label: string) {};

        //this.scene.add(new THREE.AmbientLight(0xff0000));
        // stencil: DeploymentIcon cuts the enemy-zone holes out of the mine deployment area with
        // the stencil buffer. three r163+ no longer allocates one unless asked.
        try {
            this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, stencil: true });
        } catch (error) {
            // No WebGL context (old GPU or driver, hardware acceleration off). Explain it on
            // screen, then rethrow so the page load stops where it always has.
            showWebGLUnavailable(error as { message?: string }); // whatever the WebGLRenderer threw
            throw error;
        }
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.localClippingEnabled = true;

        jQuery(this.renderer.domElement).addClass("webglCanvas").appendTo(canvasId);

        this.initEventListeners();

        this.initialized = true;
        _step('WebGLRenderer create');
        this.hexGridRenderer.renderHexGrid(this.scene, ZOOM_MIN, ZOOM_MAX);
        _step('renderHexGrid');
        this.phaseDirector.receiveGamedata(gamedata, this);
        _step('receiveGamedata (ship icons)');
        // the player's default view (Player Settings): a game opens in 3D if they chose it
        if ((window.Settings?.settings as { DefaultView?: string } | undefined)?.DefaultView === '3d') this.setView3D(true);
        // WebGL 1 (threeWebgl1.ts): no star canvas, it draws with the latest three
        this.starField = window.fvWebgl1 ? NO_STARS : new window.StarField(this);
        // Seed the render budget so the opening (synchronous) scene paints before
        // the loop idles. Asynchronously-loaded ship icon textures self-trigger a
        // render when they resolve (see webglSprite), so this only needs to cover
        // the initial hex grid + already-built sprites.
        this.requestRender();
        this.render();
        _step('first render');
    }

    receiveGamedata(gamedata: GameData): void {
        if (!this.phaseDirector) {
            return;
        }

        this.phaseDirector.receiveGamedata(gamedata, this);
        this.requestRender();
    }

    customEvent(name: string | undefined, payload?: unknown): void { // payload optional: e.g. CloseSystemInfo is sent without one; name undefined for an unbound key
        if (!this.initialized) {
            return;
        }

        this.phaseDirector.relayEvent(name, payload);
        this.requestRender();
    }

    moveCamera(position: Point): void {
        if (!this.initialized) {
            return;
        }

        this.camera.position.x -= position.x * this.zoom * this.zoom;
        this.camera.position.y += position.y * this.zoom * this.zoom;
        this.rig3D?.setTarget(this.camera.position);
        this.hexGridRenderer.followCamera(this.camera.position);

        this.coordinateConverter.onCameraMoved(this.camera.position);
        this.phaseDirector.relayEvent('ScrollEvent', this.camera.position);
        this.requestRender();
    }

    moveCameraTo(position: Point): void {
        if (!this.initialized) {
            return;
        }

        this.camera.position.x = position.x;
        this.camera.position.y = position.y;
        this.rig3D?.setTarget(this.camera.position);
        this.hexGridRenderer.followCamera(this.camera.position);

        this.coordinateConverter.onCameraMoved(this.camera.position);
        this.phaseDirector.relayEvent('ScrollEvent', this.camera.position);
        this.requestRender();
    }

    zoomCamera(zoom: number, animationReady?: boolean): void {
        this.zoom = zoom;

        if (!this.initialized) {
            return;
        }

        this.camera.left = this.zoom * this.width / -2;
        this.camera.right = this.zoom * this.width / 2;
        this.camera.top = this.zoom * this.height / 2;
        this.camera.bottom = this.zoom * this.height / -2;

        this.camera.updateProjectionMatrix();
        this.rig3D?.setZoom(this.zoom);

        this.coordinateConverter.onZoom(this.zoom);
        this.hexGridRenderer.onZoom(this.zoom);

        this.phaseDirector.relayEvent('ZoomEvent', {
            zoom: this.zoom,
            animationReady: Boolean(animationReady)
        });

        // the stars fade with it (StarField.visible)
        window.jQuery('#background').css({ opacity: backgroundOpacity(zoom) });
        this.requestRender();
    }

    // Request a short burst of full-render frames. Call from any path that
    // changes what is on the board outside the animation list (input events,
    // new gamedata, camera moves). Cheap and idempotent — safe to over-call.
    requestRender(): void {
        this.framesToRender = this.renderBurst;
    }

    render(): void {
        // Always keep the loop alive; gating decides whether to do real work.
        requestAnimationFrame(this.render.bind(this));

        const zooming = this.zoomTarget && this.zoomTarget != this.zoom;
        const animating = this.phaseDirector && this.phaseDirector.isAnimating();
        // 3D view: a model's spinning part in view keeps the board drawing, SPIN_FRAME_MS apart
        // (the clock only read then: the comparison tests count performance.now() calls)
        let spinning = false;
        // the jump vortices' cones (jumpVortex3D.ts) burn too while one is on the screen, GATE_FRAME_MS apart
        const gateCamera = this.view3D && this.rig3D ? this.rig3D.camera : this.camera;
        const conesShown = this.jumpCones?.all().filter((cone) => cone.shown(gateCamera)) ?? [];
        const gateShown = conesShown.length > 0;
        // the dust zone's cloud drifts while it is on the screen, as a spinning part
        const dust = this.view3D && this.rig3D ? dustCloud(this) : null;
        const drifting = Boolean(dust?.inView(this.rig3D!.camera));
        if (this.shipModels?.spinningInView || gateShown || drifting) {
            const now = performance.now();
            // a cone redraws faster while it opens or closes
            const gateFrame = Math.min(GATE_FRAME_MS, ...conesShown.map((cone) => cone.frameMs(now)));
            spinning = now - (this.lastSpinFrame ?? 0) >= Math.min(this.shipModels?.spinningInView || drifting ? SPIN_FRAME_MS : Infinity, gateShown ? gateFrame : Infinity);
            if (spinning) this.lastSpinFrame = now;
        }

        if (this.framesToRender <= 0 && !zooming && !animating && !spinning) {
            return; // Idle: skip the expensive phase + WebGL render this frame.
        }

        if (this.framesToRender > 0) {
            this.framesToRender--;
        }

        this.phaseDirector.render(this.scene, this.coordinateConverter, this.zoom);
        // Draw order from renderOrder, not z (3D view step 1b, renderer/drawOrder.ts). The pass needs
        // the world matrices, so update them here and let renderer.render skip its own update.
        // In 3D the board is pressed flat and drawn without depth testing, in that same order.
        // the jump vortices: cones in place of their flat art (not with a test's stand-in renderer)
        if (typeof this.renderer.getDrawingBufferSize === 'function' && !window.fvWebgl1) {
            (this.jumpCones ??= new JumpVortexCones()).sync((this.phaseDirector.shipIconContainer?.getArray() ?? []) as never);
        }
        if (this.shipModels) {
            const icons = this.phaseDirector.shipIconContainer?.getArray() ?? [];
            const rig = this.rig3D;
            const focus = rig ? { ...rig.target, radius: shadowRadius(rig.zoom, this.width, this.height), yaw: rig.yaw } : undefined;
            this.shipModels.sync(icons as unknown as ModelledIcon[], Boolean(this.view3D), this.scene, BOARD_Z_SCALE_3D, focus);
        }
        this.dust3D?.update(Boolean(this.view3D), this.rig3D?.target);
        if (this.view3D && this.dust3D) driftFlatDust(this);
        placeEWLines.call(this);
        this.scene.updateMatrixWorld();
        if (this.view3D) assignDrawOrder(this.scene, BOARD_Z_SCALE_3D, true); else assignDrawOrder(this.scene);
        const autoUpdate = this.scene.matrixWorldAutoUpdate;
        this.scene.matrixWorldAutoUpdate = false;
        // 3D: the ship models' cavity pre-pass (ridges and grooves, renderer/modelCavity.ts)
        if (this.view3D && this.rig3D && this.shipModels) this.shipModels.renderCavity(this.renderer, this.scene, this.rig3D.camera);
        this.renderer.render(this.scene, this.view3D && this.rig3D ? this.rig3D.camera : this.camera);
        if (this.view3D && this.rig3D && this.shipModels) this.shipModels.renderBloom(this.renderer, this.scene, this.rig3D.camera);
        // the jump vortices' cones over the board
        this.jumpCones?.render(this.renderer, this.view3D && this.rig3D ? this.rig3D.camera : this.camera);
        this.scene.matrixWorldAutoUpdate = autoUpdate;
        animateZoom.call(this);
        this.starField.render();
    }

    initEventListeners(): this {
        const jQuery = window.jQuery;
        bindMouseWheelEvent.call(this, this.element);
        animateZoom.call(this);

        jQuery(window).resize(this.onWindowResize.bind(this));
        // jQuery's event types don't declare originalEvent.touches; the handlers read what BoardInputEvent lists.
        this.element.on("mousedown", this.mouseDown.bind(this) as JqHandler);
        this.element.on("mouseup", this.mouseUp.bind(this) as JqHandler);
        this.element.on("mouseout", this.mouseOut.bind(this) as JqHandler);
        this.element.on("mouseover", this.mouseOver.bind(this) as JqHandler);
        this.element.on("mousemove", this.mouseMove.bind(this) as JqHandler);
        this.element.on("touchmove", this.touchmove.bind(this) as unknown as JqHandler);
        this.element.on("touchstart", this.touchstart.bind(this) as unknown as JqHandler);
        this.element.on("touchend", this.touchend.bind(this) as unknown as JqHandler);

        jQuery(window).on("keydown", this.keyDown.bind(this) as unknown as JqHandler);
        jQuery(window).on("keyup", this.keyUp.bind(this) as unknown as JqHandler);

        return this;
    }

    /** Switches between the 2D view and the 3D view (step 2a). The 3D camera starts tilted, north up. */
    setView3D(on: boolean): void {
        if (!this.initialized || Boolean(this.view3D) === on) return;
        // WebGL 1 (threeWebgl1.ts): the 3D view needs the latest three, which needs WebGL 2
        if (on && window.fvWebgl1) return;
        if (on && !this.rig3D) this.rig3D = new CameraRig3D(this.width, this.height);
        if (on && !this.shipModels) {
            this.shipModels = new ShipModels3D(() => this.requestRender(), this.renderer);
            // ships sharing a hex stack (ShipModels3D.stack): where each is, the hexes it starts and ends its move in
            this.shipModels.stackPlace = (model) => {
                const icon = model as unknown as ShipIcon;
                const at = icon.getPosition();
                const last = icon.getLastMovement();
                const hexes = [icon.getFirstMovementOnTurn(last.turn).position, last.position];
                const place = {
                    x: at.x, y: at.y, hexes: hexes.map((hex) => {
                        const centre = this.coordinateConverter.fromHexToGame(hex);
                        return { key: hex.q + ',' + hex.r, x: centre.x, y: centre.y };
                    })
                };
                return { ...place, ...cinematicStack(icon, place.hexes[0]!.key, place.hexes[1]!.key) };
            };
            // a multi-hex asteroid's hexes (asteroids3D.ts 'body'): where the game has them (its hexOffsets turned to its
            // facing, as weaponManager's occupied hexes), in the unit's own frame (its sprite's turn taken back out)
            this.shipModels.terrainHexes = (model) => {
                const icon = model as unknown as ShipIcon;
                const ship = icon.ship as Ship & { hexOffsets?: { q: number; r: number }[] };
                if (!ship.hexOffsets?.length) return null;
                const position = window.shipManager.getShipPosition(ship);
                const facing = window.shipManager.movement.getLastCommitedMove(ship)?.facing || 0;
                const origin = this.coordinateConverter.fromHexToGame(position);
                const turn = -((icon as unknown as { shipSprite?: { mesh: { rotation: { z: number } } } }).shipSprite?.mesh.rotation.z ?? 0);
                const hexes = [position, ...ship.hexOffsets.map((offset) => window.mathlib.getRotatedHex(position, offset, facing))];
                return hexes.map((hex) => {
                    const at = this.coordinateConverter.fromHexToGame(hex);
                    const dx = at.x - origin.x, dy = at.y - origin.y;
                    return { x: dx * Math.cos(turn) - dy * Math.sin(turn), y: dx * Math.sin(turn) + dy * Math.cos(turn) };
                });
            };
            // lowest the ship that was in the hex first: lower initiative moves first (hasBetterInitive
            // breaks ties by initiative bonus, then ship id)
            this.shipModels.stackOrder = (a, b) =>
                window.shipManager.hasBetterInitive(a.ship as Ship, b.ship as Ship) ? 1 : -1;
        }
        this.view3D = on;
        this.phaseDirector?.ballisticIconContainer?.refreshSceneObjects?.(); // the nebula's board plane: 2D only (the sky in 3D)
        if (this.rig3D) {
            this.rig3D.setTarget(this.camera.position);
            this.rig3D.setZoom(this.zoom);
        }
        this.scene.scale.z = on ? BOARD_Z_SCALE_3D : 1;
        this.coordinateConverter.setCamera(on ? this.rig3D!.camera : this.camera);
        this.cameraChanged();
        // the on-screen 2D/3D button (EwButtons) follows this, whoever switched
        window.dispatchEvent(new CustomEvent('View3DToggled', { detail: { on } }));
    }

    /** After the 3D camera turned or tilted: DOM overlays re-anchor to the board, the scene repaints. */
    cameraChanged(): void {
        this.phaseDirector.relayEvent('ScrollEvent', this.camera.position);
        this.requestRender();
    }

    touchstart(event: BoardTouchEvent): void {
        this.requestRender();
        this.lastTouchMove = event;
        if (event.originalEvent.touches.length === 1) {
            // Long-press = touchscreen equivalent of Shift+Click. Fires a synthetic click
            // with shiftKey:true after LONG_PRESS_MS, cancelled by movement, lift, or pinch.
            this.longPressFired = false;
            clearTimeout(this.longPressTimer as ReturnType<typeof setTimeout> | undefined);
            const t0 = event.originalEvent.touches[0] as Touch;
            this.longPressStartPos = { x: t0.pageX, y: t0.pageY };
            const self = this;
            this.longPressTimer = setTimeout(function () {
                self.longPressTimer = null;
                self.longPressFired = true;
                if (navigator.vibrate) navigator.vibrate(30);
                self.click(self.lastTouchMove as BoardTouchEvent, { shiftKey: true }); // set by touchstart just before
            }, 500);
            this.mouseDown(event);
        } else if (event.originalEvent.touches.length === 2) {
            clearTimeout(this.longPressTimer as ReturnType<typeof setTimeout> | undefined);
            this.longPressTimer = null;
            if (this.view3D) this.lastFingers = touchFingers(event);
            event.stopPropagation();
            event.preventDefault();
        }
    }

    touchmove(event: BoardTouchEvent): void {
        event.stopPropagation();
        event.preventDefault();
        this.requestRender();

        this.lastTouchMove = event;

        if (this.longPressTimer && this.longPressStartPos && event.originalEvent.touches.length === 1) {
            const t = event.originalEvent.touches[0] as Touch;
            const dx = t.pageX - this.longPressStartPos.x;
            const dy = t.pageY - this.longPressStartPos.y;
            if (Math.hypot(dx, dy) > 10) {
                clearTimeout(this.longPressTimer as ReturnType<typeof setTimeout> | undefined);
                this.longPressTimer = null;
            }
        }

        if (event.originalEvent.touches.length === 1 && !this.lastPinchDistance) {
            if (window.gamedata.showLoS) {
                this.doMouseMove(event);
            } else {
                this.drag(event);
            }
        } else if (event.originalEvent.touches.length === 2) {
            const dist = Math.hypot(
                (event.originalEvent.touches[0] as Touch).pageX - (event.originalEvent.touches[1] as Touch).pageX,
                (event.originalEvent.touches[0] as Touch).pageY - (event.originalEvent.touches[1] as Touch).pageY
            );
            if (!this.lastPinchDistance) {
                this.lastPinchDistance = dist;
                if (this.view3D) this.lastFingers = touchFingers(event);
                return;
            }
            const delta = dist - this.lastPinchDistance;
            let zoom = this.zoom * (1 - (delta * 0.02));

            if (zoom < ZOOM_MIN) zoom = ZOOM_MIN;
            if (zoom > ZOOM_MAX) zoom = ZOOM_MAX;

            this.zoomTarget = zoom;
            this.zoomCamera(zoom);
            this.lastPinchDistance = dist;
            if (this.view3D && this.rig3D) this.turnByFingers(touchFingers(event));
        }
    }

    /** 3D view, two fingers: the board turns with the line between them, and tilts as both slide up or down together. */
    turnByFingers(fingers: FingerPair): void {
        if (this.lastFingers && this.rig3D) {
            const move = twoFingerMove(this.lastFingers, fingers);
            this.rig3D.rotate(move.twist);
            this.rig3D.tiltBy(-move.slide * TOUCH_TILT_PER_PIXEL);
            this.cameraChanged();
        }
        this.lastFingers = fingers;
    }

    touchend(event: BoardTouchEvent): void {
        event.stopPropagation();
        event.preventDefault();
        this.requestRender();

        clearTimeout(this.longPressTimer as ReturnType<typeof setTimeout> | undefined);
        this.longPressTimer = null;

        if (event.originalEvent.touches.length === 0) {
            if (!this.lastPinchDistance) {
                this.mouseUp(this.lastTouchMove as BoardTouchEvent); // TYPE-ODDITY: null if touchend comes without a touchstart
            }
            this.lastTouchMove = null;
            this.lastPinchDistance = null;
            if (this.lastFingers) this.lastFingers = null;
        } else if (event.originalEvent.touches.length === 1) {
            this.phaseDirector.relayEvent('ZoomEvent', {
                zoom: this.zoom,
                animationReady: true
            });
        }
    }

    onWindowResize(): void {
        if (!this.initialized) return; // Guard: may fire before init() completes
        this.width = window.jQuery('#pagecontainer').width() as number;
        this.height = window.jQuery('#pagecontainer').height() as number;

        this.zoomCamera(this.zoom);

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.rig3D?.resize(this.width, this.height);
        this.coordinateConverter.onResize(window.innerWidth, window.innerHeight);
        // TS only: the board moved on screen, so what follows it (the movement UI, the ship card, the thrust ring) is put
        // back over its ship - as after a scroll. Legacy left them where they were until the next scroll or zoom.
        this.phaseDirector?.relayEvent('ScrollEvent', this.camera.position);
        // TS: legacy threw the starfield away here (its own was switched off). This one, and the 3D
        // sky it draws, follow the new size on their next frame (StarField.draw); thrown away, the
        // sky was gone until the page reloaded.
    }

    keyDown(event: BoardKeyEvent): void {
        if (handleCameraKey(this, event)) return;
        const action = window.Settings.matchEvent(event);
        // Spacebar's defaults (page scroll, "clicking" the focused button) would
        // fight the replay play/pause toggle — suppress them, but never while the
        // user is typing in a form field.
        if (action === "TogglePlayPause" && !isTypingTarget(event.target)) {
            event.preventDefault();
        }
        this.customEvent(action, { up: false });
    }

    keyUp(event: BoardKeyEvent): void {
        const action = window.Settings.matchEvent(event);
        if (action === "TogglePlayPause" && !isTypingTarget(event.target)) {
            event.preventDefault();
        }
        this.customEvent(action, { up: true });
    }

    mouseDown(event: BoardInputEvent): void {
        event.stopPropagation();
        event.preventDefault();
        this.requestRender();
        const pos = getMousePositionInObservedElement.call(this, event);
        const gamePos = this.coordinateConverter.fromViewPortToGame(pos);

        if (window.gamedata.showLoS && (event.button === 0 || event.type === 'touchstart')) {
            const hexPos = this.coordinateConverter.fromGameToHex(gamePos, true);
            const payload = getPositionObject.call(this, pos, gamePos, hexPos);
            payload.button = event.button;
            this.phaseDirector.relayEvent('MouseDownEvent', payload);
            return;
        }

        this.draggingStartPosition = getPositionObject(pos, gamePos);
        this.lastDraggingPosition = getPositionObject(pos, gamePos);

        // 3D: the player's buttons (Player Settings; Settings.CameraPanButton / CameraRotateButton, right and left by
        // default). The rotate button's drag turns and tilts the view, the pan button's drags the board; the third
        // button's drag does nothing. A plain click with any of them still clicks. (2D: any button pans, as before.)
        const cameraButtons = window.Settings?.settings as { CameraRotateButton?: number; CameraPanButton?: number } | undefined;
        const rotateButton = cameraButtons?.CameraRotateButton ?? 2;
        const panButton = cameraButtons?.CameraPanButton ?? 0;
        if (this.view3D && this.rig3D && event.button === rotateButton) {
            // 3D: the rotate button's drag turns (sideways) and tilts (up/down) the view; a plain click still clicks.
            const rig = this.rig3D;
            this.dragging = (drag) => {
                if (drag.release || !drag.delta) return;
                dragTurn(rig, drag.delta.view.x, drag.delta.view.y);
                this.cameraChanged();
            };
            return;
        }

        if (this.view3D && this.rig3D && event.type !== 'touchstart' && event.button !== panButton) {
            this.dragging = () => { }; // tracked (a drag is no click), moves nothing
            return;
        }

        const self = this;
        const payload: DragPayload = {
            start: this.draggingStartPosition,
            ctrlKey: event.ctrlKey,
            altKey: event.altKey,
            shiftKey: event.shiftKey,
            metaKey: event.metaKey,
            capture: function capture(callback: DragHandler) {
                self.dragging = callback;
                payload.stopped = true;
            }
        };

        scroll.call(this, payload);
    }

    mouseUp(event: BoardInputEvent): void {
        event.stopPropagation();
        event.preventDefault();
        this.requestRender();

        if (this.distanceDragged < this.draggingDistanceTreshold && !this.longPressFired) this.click(event);
        this.longPressFired = false;

        if (this.dragging) this.dragging({ release: true });

        this.distanceDragged = 0;
        this.dragging = false;
    }

    mouseOut(_e: unknown): void {
        this.requestRender();
        if (this.dragging) this.fireEvent('DragEvent', { release: true });

        this.fireEvent('MouseOutEvent', {});
        if (this.shipModels) this.shipModels.hovered = null;

        this.distanceDragged = 0;
        this.dragging = false;
    }

    mouseOver(_e: unknown): void { }

    mouseMove(event: BoardInputEvent): void {
        this.requestRender();
        if (this.dragging) this.drag(event); else this.doMouseMove(event);
    }

    doMouseMove(event: BoardInputEvent): void {
        const pos = getMousePositionInObservedElement.call(this, event);
        const gamePos = this.coordinateConverter.fromViewPortToGame(pos);
        const hexPos = this.coordinateConverter.fromGameToHex(gamePos);

        const payload = pickModel.call(this, pos, getPositionObject(pos, gamePos, hexPos));
        // 3D: the hovered model shows its side's colour (ShipModels3D.hovered)
        if (this.shipModels) {
            const hovered = payload.pickedShipId === undefined ? null
                : this.phaseDirector.shipIconContainer?.getById(payload.pickedShipId) ?? null;
            this.shipModels.hovered = hovered as unknown as ModelledIcon | null;
        }
        this.phaseDirector.relayEvent('MouseMoveEvent', payload);
    }

    drag(event: BoardInputEvent): void {
        const pos = getMousePositionInObservedElement.call(this, event);
        const gamePos = this.coordinateConverter.fromViewPortToGame(pos);
        const current = getPositionObject(pos, gamePos);

        if (!this.lastDraggingPosition) {
            this.lastDraggingPosition = current;
        }

        const deltaView = {
            x: pos.x - this.lastDraggingPosition.view.x,
            y: pos.y - this.lastDraggingPosition.view.y
        };

        const deltaGame = {
            x: (pos.x - this.lastDraggingPosition.view.x) * (1 / this.zoom),
            y: (pos.y - this.lastDraggingPosition.view.y) * (1 / this.zoom)
        };

        const payload = {
            start: this.draggingStartPosition,
            previous: this.lastDraggingPosition,
            current: current,
            delta: getPositionObject(deltaView, deltaGame)
        };

        this.distanceDragged += window.mathlib.distance({ x: 0, y: 0 }, deltaView);
        this.lastDraggingPosition = current;
        this.dragging && this.dragging(payload);
    }

    click(event: BoardInputEvent, modifierOverride?: ModifierOverride): void {
        this.requestRender();
        const pos = getMousePositionInObservedElement.call(this, event);
        const gamePos = this.coordinateConverter.fromViewPortToGame(pos);
        const hexPos = this.coordinateConverter.fromGameToHex(gamePos, true);
        const payload = pickModel.call(this, pos, getPositionObject.call(this, pos, gamePos, hexPos));
        payload.button = event.button;
        payload.ctrlKey = !!(modifierOverride && modifierOverride.ctrlKey) || !!event.ctrlKey;
        payload.altKey = !!(modifierOverride && modifierOverride.altKey) || !!event.altKey;
        payload.shiftKey = !!(modifierOverride && modifierOverride.shiftKey) || !!event.shiftKey;
        payload.metaKey = !!(modifierOverride && modifierOverride.metaKey) || !!event.metaKey;

        console.log(payload);
        if (this.lastPositionClicked) {
            //console.log("direction", mathlib.getCompassHeadingOfPoint(hexPos, this.lastPositionClicked));
        }

        this.phaseDirector.relayEvent('ClickEvent', payload);

        if (!this.lastPositionClicked) {
            //console.log("set last position clicked");
            this.lastPositionClicked = hexPos;
        }
    }

    fireEvent(_eventName: string, _payload: unknown): void { }
}

/** The flat dust's layers' drift (game units a second, and its heading), first layer first. */
const FLAT_DUST_DRIFT = [{ speed: 5, angle: 0.6 }, { speed: 3.5, angle: 2.3 }];

/**
 * 3D view: the dust zone's flat dust (BallisticIconContainer's 'dustzone' object: the mesh and its layer children)
 * drifts slowly, each layer its own way, as the cloud over it - moving its textures' offsets (in tiles: game units
 * times the repeat). Only in 3D, where the cloud already keeps the board drawing; in 2D it lies still.
 */
function driftFlatDust(scene: webglScene): void {
    const dust = (scene.phaseDirector?.ballisticIconContainer as { sceneObjects?: Map<string, { object: Object3DLike }> } | undefined)?.sceneObjects?.get('dustzone')?.object;
    if (!dust) return;
    const seconds = performance.now() / 1000;
    let layer = 0;
    dust.traverse((object) => {
        const map = (object as { material?: { map?: { offset: { set(x: number, y: number): void }; repeat: { x: number } } } }).material?.map;
        if (!map) return;
        const drift = FLAT_DUST_DRIFT[layer++ % FLAT_DUST_DRIFT.length]!;
        const tiles = drift.speed * seconds * map.repeat.x;
        map.offset.set(Math.cos(drift.angle) * tiles, Math.sin(drift.angle) * tiles);
    });
}
type Object3DLike = { traverse(callback: (object: unknown) => void): void };

/**
 * The scene's dust cloud (dust3D.ts), built the first time it is asked for in a game with a dust zone
 * (gamedata.rules.dustZone: its hexes as [r, first q, last q] spans, or coverage 100 for the whole board).
 */
/** The star field's stand-in on WebGL 1 (threeWebgl1.ts): the plain map picture, no stars. */
const NO_STARS = { render() {}, cleanUp() {}, setShown: () => false, visible: () => false } as unknown as StarField;

function dustCloud(scene: webglScene): DustCloud3D | null {
    if (scene.dust3D !== undefined) return scene.dust3D;
    const zone = window.gamedata?.rules?.dustZone as { coverage?: string | number; spans?: [number, number, number][] } | undefined;
    const full = parseInt(String(zone?.coverage), 10) === 100;
    const spans = Array.isArray(zone?.spans) ? zone!.spans : [];
    if (!zone || (!full && !spans.length) || typeof scene.renderer.getDrawingBufferSize !== 'function') return (scene.dust3D = null);
    const hexes: { x: number; y: number }[] = [];
    for (const [r, first, last] of spans) {
        for (let q = first; q <= last; q++) hexes.push(scene.coordinateConverter.fromHexToGame(new window.hexagon.Offset(q, r)));
    }
    scene.dust3D = new DustCloud3D(hexes, full, window.Config.HEX_SIZE, BOARD_Z_SCALE_3D);
    scene.scene.add(scene.dust3D.group);
    return scene.dust3D;
}

legacyPrototype(webglScene, [
    'init', 'receiveGamedata', 'customEvent', 'moveCamera', 'moveCameraTo', 'zoomCamera', 'requestRender', 'render',
    'initEventListeners', 'setView3D', 'cameraChanged', 'turnByFingers', 'touchstart', 'touchmove', 'touchend', 'onWindowResize', 'keyDown', 'keyUp', 'mouseDown',
    'mouseUp', 'mouseOut', 'mouseOver', 'mouseMove', 'doMouseMove', 'drag', 'click', 'fireEvent'
]);

function hasWebGLContext(type: string): boolean {
    try {
        return !!document.createElement('canvas').getContext(type);
    } catch (e) {
        return false;
    }
}

// The notice for a browser that cannot create the renderer: the game's error dialog (confirm.error), whose OK
// goes back to the games list - the page load stops at the renderer, so there is no game behind it. The
// WebGL 2 / WebGL 1 probe goes in the details line: game.php loads three r162 (threeWebgl1.ts) where there
// is no WebGL 2, so reaching here means neither worked (or WebGL 2 was there and the renderer still failed).
function showWebGLUnavailable(error: { message?: string } | null | undefined): void {
    const yesNo = function (ok: boolean) { return ok ? 'available' : 'unavailable'; };
    const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const details = (error && error.message ? error.message + ' ' : '')
        + '(WebGL 2: ' + yesNo(hasWebGLContext('webgl2'))
        + ', WebGL 1: ' + yesNo(hasWebGLContext('webgl'))
        + (window.fvWebgl1 ? ', the WebGL 1 board' : '') + ')';
    window.confirm.error('<b>The game map can\'t be displayed.</b><br>'
        + 'This browser couldn\'t start WebGL, the graphics system Fiery Void uses to draw the map. Things to try:'
        + '<ul><li>Turn on hardware acceleration in your browser settings, then restart the browser.</li>'
        + '<li>Update your graphics drivers.</li>'
        + '<li>Try a different browser.</li></ul>'
        + 'OK goes back to the games list.'
        + '<span class="details">' + escape(details) + '</span>',
        function () { window.location.href = 'games.php'; });
    window.jQuery('.confirm.error').last().addClass('webglUnavailable');
}

// True when the key event originates from an editable field, so global
// shortcuts (e.g. spacebar play/pause) don't hijack normal typing.
function isTypingTarget(target: HTMLElement | null): boolean {
    if (!target) {
        return false;
    }
    const tag = (target.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function scroll(this: webglScene, payload: DragPayload): void {
    if (payload.stopped) return;

    if (payload.capture) {
        payload.capture(scroll.bind(this));
        return;
    }

    if (payload.release) return;

    if (this.view3D && payload.start && payload.current) {
        // 3D: keep the board point grabbed at the start of the drag under the cursor. current.game is
        // where the cursor is now on the board, through the camera as it is before this move.
        this.moveCameraTo({
            x: this.camera.position.x + payload.start.game.x - payload.current.game.x,
            y: this.camera.position.y + payload.start.game.y - payload.current.game.y
        });
        return;
    }

    const position = {
        x: (payload.delta as PositionObject).game.x, // a move: drag always sets delta
        y: (payload.delta as PositionObject).game.y
    };

    this.moveCamera(position);
}

/** The 3D view's keys (see KEY_TOGGLE_3D / ROTATE_KEYS). True if the key was the camera's. */
function handleCameraKey(scene: webglScene, event: BoardKeyEvent): boolean {
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || isTypingTarget(event.target)) return false;
    if (event.keyCode === KEY_TOGGLE_3D) {
        event.preventDefault();
        scene.setView3D(!scene.view3D);
        return true;
    }
    const turn = event.keyCode === undefined ? undefined : ROTATE_KEYS[event.keyCode];
    if (!turn || !scene.view3D || !scene.rig3D) return false;
    event.preventDefault();
    scene.rig3D.rotate(turn[0]);
    scene.rig3D.tiltBy(turn[1]);
    scene.cameraChanged();
    return true;
}

function animateZoom(this: webglScene): void {
    if (this.zoomTarget && this.zoomTarget != this.zoom) {
        const glide = zoomGlide(this.zoom, this.zoomTarget);
        if (glide.arrived) this.zoomCamera(glide.zoom, true); else this.zoomCamera(glide.zoom);
    }
}

function mouseWheel(this: webglScene, e: Any): void { // the DOM wheel event (legacy DOMMouseScroll detail / mousewheel wheelDelta)
    e = e ? e : window.event;
    /* A trackpad's two-finger swipe over the board is the camera's: cancelled so the browser does not also take a
       sideways one as its history gesture (Mac: swipe = back/forward). The page's CSS (overscroll-behavior-x: none,
       tactical.css) covers Chrome/Edge/Firefox; this, Safari. */
    if (e.cancelable !== false && typeof e.preventDefault === 'function') e.preventDefault();
    const wheelData = e.detail ? e.detail * -1 : e.wheelDelta / 40;

    let step = 0;
    if (wheelData < 0) step = 1; else step = -1;

    changeZoom.call(this, step);
}

function changeZoom(this: webglScene, zoom: number): void {
    this.zoominprogress = false;
    this.zoomTarget = wheelZoomTarget(this.zoom, zoom);
}

function bindMouseWheelEvent(this: webglScene, element: Any): void { // the JQuery object, then its DOM element (reassigned)
    element = element.get(0);
    if (element.addEventListener) {
        element.addEventListener('DOMMouseScroll', mouseWheel.bind(this), false);
        element.addEventListener('mousewheel', mouseWheel.bind(this), false);
    }
}

function getMousePositionInObservedElement(this: webglScene, event: BoardInputEvent): { x: number; y: number } {
    if (event.originalEvent.touches) {
        return {
            x: (event.originalEvent.touches[0] as Touch).pageX - (this.element.offset() as JQuery.Coordinates).left,
            y: (event.originalEvent.touches[0] as Touch).pageY - (this.element.offset() as JQuery.Coordinates).top
        };
    }

    return {
        x: event.pageX - (this.element.offset() as JQuery.Coordinates).left, // the canvas container is in the document
        y: event.pageY - (this.element.offset() as JQuery.Coordinates).top
    };
}

/** The first two touches, page pixels. */
function touchFingers(event: BoardTouchEvent): FingerPair {
    const t = event.originalEvent.touches;
    return [{ x: (t[0] as Touch).pageX, y: (t[0] as Touch).pageY }, { x: (t[1] as Touch).pageX, y: (t[1] as Touch).pageY }];
}

/**
 * 3D view: a ship model under the mouse is what the mouse is on, as if it were alone in its hex (a model
 * stands above the board, over some other hex): the payload's game point and hex become the ship's,
 * and pickedShipId names it (PhaseStrategy getInterestingStuffInPosition). Elsewhere, as it was.
 */
function pickModel<T extends PositionObject>(this: webglScene, pos: Point, payload: T): T {
    if (!this.view3D || !this.rig3D || !this.shipModels) return payload;
    const icon = this.shipModels.pick(this.rig3D.camera, { x: pos.x / this.width * 2 - 1, y: 1 - pos.y / this.height * 2 });
    const id = icon?.ship.id;
    if (!icon || id === undefined) return payload;
    const game = (icon as unknown as ShipIcon).getPosition();
    payload.game = { x: game.x, y: game.y };
    payload.hex = this.coordinateConverter.fromGameToHex(payload.game);
    payload.pickedShipId = id;
    return payload;
}

/**
 * 3D view: the OEW lines shown (EWIconContainer: a hovered or selected ship's) run from the centre of
 * one ship's model to the centre of the other's, each frame, as the models move and stack. A ship without
 * a model keeps its end on the board. Back in 2D, the lines shown go back flat between the hexes.
 */
function placeEWLines(this: webglScene): void {
    const container = this.phaseDirector?.ewIconContainer;
    const in3D = Boolean(this.view3D && this.shipModels);
    if (!container || (!in3D && !this.ewLines3D)) return;
    this.ewLines3D = in3D;
    for (const line of container.ewIcons) {
        if (!line.sprite.mesh.visible) continue;
        const start = line.shipIcon.getPosition();
        const end = line.targetIcon.getPosition();
        if (!in3D) {
            line.sprite.setStartAndEnd(start, end);
            continue;
        }
        const at = (icon: ShipIcon, point: Point) => {
            const centre = this.shipModels!.centrePoint(icon as unknown as ModelledIcon, this.scene);
            return centre ? { x: centre.x, y: centre.y, z: centre.z } : point;
        };
        line.sprite.setStartAndEnd(at(line.shipIcon, start), at(line.targetIcon, end));
    }
}

function getPositionObject(view: Point, game: Point, hex?: Offset): PositionObject {
    const o: PositionObject = {
        view: view,
        game: game
    };

    if (hex) {
        o.hex = hex;
    }

    return o;
}

/**
 * What the legacy file did after its IIFE (ship-window redesign Stage 2a, SHIPWINDOW_REDESIGN_PLAN.md
 * §4.1): the React UI raises its events through the page-agnostic window.uiEvents relay. On pages
 * with a WebGL map every UI event funnels INTO webglScene.customEvent, so the PhaseDirector relay
 * chain and the render request (idle render-loop gating) behave exactly as before. gamelobby.php
 * never loads this file and installs its own handler instead. The handler reads webglScene from
 * the target at call time, as the legacy one read window.webglScene.
 */
export function installWebglSceneUiEventHandler(target: Window): void {
    if (target.uiEvents) {
        target.uiEvents.setHandler(function (name, payload: unknown) {
            target.webglScene.customEvent(name, payload);
        });
    }
}

/**
 * The cinematic replay's stacking (ShipModels3D StackPlace progress/start/end): how far through its move the ship is
 * (its own movement animation, else the movement step's), the hex it starts the turn in - none if it came onto the
 * board this turn (deployed, launched, jumped in) - and the one it ends it in - none if it is gone by then (destroyed,
 * jumped out; a flight docking keeps its place, its dock plays in the movement). Nothing outside the cinematic replay (the step-by-step replay and the game stack as they did).
 */
function cinematicStack(icon: ShipIcon, startHex: string, endHex: string): { progress?: number; start?: string | null; end?: string | null } {
    const gamedata = window.gamedata as unknown as { replay?: boolean; turn: number } | undefined;
    if (!gamedata?.replay || !replaySettings.simultaneous) return {};
    const strategy = (window.webglScene as unknown as { phaseDirector?: { phaseStrategy?: { animationStrategy?: {
        movementAnimations?: Record<string, { time: number; getDuration(): number } | undefined>;
        totalAnimationTime?: number; movementPhaseStartTime?: number | null; firingPhaseStartTime?: number | null;
    } } } } | undefined)?.phaseDirector?.phaseStrategy?.animationStrategy;
    if (!strategy?.movementAnimations || typeof strategy.totalAnimationTime !== 'number') return {};
    const now = strategy.totalAnimationTime;
    const ship = icon.ship as Ship;
    const own = strategy.movementAnimations[String(ship.id)];
    let progress = 1;
    if (own && own.getDuration() > 0) progress = (now - own.time) / own.getDuration();
    else if (strategy.movementPhaseStartTime != null && strategy.firingPhaseStartTime != null && strategy.firingPhaseStartTime > strategy.movementPhaseStartTime) {
        progress = (now - strategy.movementPhaseStartTime) / (strategy.firingPhaseStartTime - strategy.movementPhaseStartTime);
    }
    const turn = gamedata.turn;
    const sm = window.shipManager;
    const arrived = Number(sm.getTurnDeployed(ship)) === turn || Number(ship.hangarLaunchTurn) === turn;
    // a flight docking this turn keeps its place in the stack all turn (its dock plays during the movement)
    const docking = Number(ship.hangarDockInto?.turn) === turn;
    const gone = !docking && (sm.getTurnDestroyed(ship) === turn || (Boolean(ship.removed) && Number(ship.removedTurn) === turn));
    return { progress, start: arrived ? null : startHex, end: gone ? null : endHex };
}
