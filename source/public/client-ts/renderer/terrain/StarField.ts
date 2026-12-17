// The starfield behind the board (published as window.StarField).
//
// Legacy's StarField (client/renderer/terrain/StarField.js) is switched off: create() and render()
// start with a bare `return;`. It fed 5000 particles through the CPU particle emitter over a fixed
// 3000 x 2000 patch. This one is new:
//
// - its own scene, camera, WebGL renderer and canvas, between the map picture (#background) and the
//   board. The board only redraws when something changes; twinkling needs a steady redraw, and on
//   its own canvas that redraw costs a few thousand points, not the whole board;
// - all motion on the GPU: stars are generated once (seeded by the game id); each frame sets a few
//   uniforms per layer: time, the layer's offset, scale and the 3D view's yaw / tilt;
// - twinkling in the shader: each star has a rate, a phase and a depth; brightness follows a
//   sharpened sine of (time * rate + phase);
// - parallax layers: a far layer moves and zooms far less than the board, a near one almost with it
//   (not realistic, looks nice);
// - endless: each layer is one square tile of stars, wrapped around the screen centre in the shader
//   (mod), so scrolling never reaches an edge. A tile is wider than the largest screen at the
//   layer's smallest scale, so it never shows twice.
//
// - pixel ratio 1 (cheap on Retina); hidden, and not drawn, while the map picture is switched off.
//
// webglScene's calls stay legacy's: new StarField(scene) after the board is built, render() each
// board frame (camera moves show at once), cleanUp().
import {
    AdditiveBlending, BufferGeometry, Float32BufferAttribute, OrthographicCamera, Points, Scene,
    ShaderMaterial, Vector2, WebGLRenderer, type PerspectiveCamera
} from 'three';
import { legacyPrototype } from '../../legacyCompat';
import { mapBackgroundUrl } from '../backgroundTint';
import { SkyDome } from './SkyDome';
import { getNebulaCanvas, getStormCanvas } from './nebulaPainting';

/** The electromagnetic storm's sky against its painting (as the eye sees it): 20% darker (user, 2026-12-12). */
const STORM_SKY_BRIGHTNESS = 0.8;
import type { ThreeObject } from '../../types/three';

/** One parallax layer. depth: share of the board's pan speed (0 = fixed, 1 = with the board); zoomShare: zoom exponent. */
export interface StarLayer {
    depth: number;
    zoomShare: number;
    /** Stars per million screen pixels at scale 1. */
    density: number;
    size: [number, number];
    /** Share of the layer's stars that are big glowing stars with rays. */
    glowing: number;
}

export const STAR_LAYERS: readonly StarLayer[] = [
    { depth: 0.02, zoomShare: 0.05, density: 500, size: [1.4, 2.2], glowing: 0 },
    { depth: 0.06, zoomShare: 0.12, density: 220, size: [1.7, 2.8], glowing: 0.004 },
    { depth: 0.14, zoomShare: 0.22, density: 70, size: [2.2, 3.4], glowing: 0.02 },
    { depth: 0.3, zoomShare: 0.32, density: 18, size: [2.6, 4.2], glowing: 0.08 }
];

/** The board's zoom range (webglScene ZOOM_MIN / ZOOM_MAX): game units per CSS pixel. */
export const BOARD_ZOOM_MIN = 0.1;
export const BOARD_ZOOM_MAX = 7;
/** A tile covers at least this many CSS pixels at the layer's smallest scale (the diagonal of a big ultrawide screen). */
const TILE_SCREEN = 4000;
/** Twinkle and redraw rate while nothing else moves. */
const TWINKLE_FPS = 30;
/** 3D view: pixels the sky moves down per degree of tilt, times (0.5 + depth). */
const TILT_PIXELS_PER_DEGREE = 6;

/** The layer's scale (layer units to CSS pixels) at a board zoom: zooming in (smaller zoom) enlarges it a little. */
export function layerScale(layer: StarLayer, zoom: number): number {
    return Math.pow(zoom, -layer.zoomShare);
}

/** Tile side in layer units: wide enough to cover TILE_SCREEN pixels at the smallest scale. */
export function tileSize(layer: StarLayer): number {
    return TILE_SCREEN / layerScale(layer, BOARD_ZOOM_MAX);
}

/** Mulberry32: a small seeded generator, so a game always gets the same sky. */
export function seededRandom(seed: number): () => number {
    let a = (seed | 0) ^ 0x5bd1e995;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export interface StarData {
    count: number;
    /** x, y in 0..1 of the tile; z unused. */
    position: Float32Array;
    /** size (CSS px), brightness 0..1, glow 0..1 (rays), angle (radians). */
    look: Float32Array;
    /** twinkle rate (radians / s), phase, depth 0..1 (how far the brightness dips). */
    twinkle: Float32Array;
    color: Float32Array;
}

/** The stars of one layer. */
export function createStars(layer: StarLayer, random: () => number): StarData {
    const tile = tileSize(layer);
    const count = Math.max(1, Math.round(layer.density * (tile * tile) / 1e6));
    const data: StarData = {
        count,
        position: new Float32Array(count * 3),
        look: new Float32Array(count * 4),
        twinkle: new Float32Array(count * 3),
        color: new Float32Array(count * 3)
    };
    for (let i = 0; i < count; i++) {
        data.position[i * 3] = random();
        data.position[i * 3 + 1] = random();
        const glowing = random() < layer.glowing;
        const size = layer.size[0] + random() * (layer.size[1] - layer.size[0]);
        data.look[i * 4] = glowing ? size * (5 + random() * 5) : size;
        data.look[i * 4 + 1] = 0.45 + random() * 0.55;
        data.look[i * 4 + 2] = glowing ? 1 : 0;
        data.look[i * 4 + 3] = random() * Math.PI;
        // most stars shimmer a little, some twinkle hard
        const hard = random() < 0.15;
        data.twinkle[i * 3] = 0.6 + random() * (hard ? 3.5 : 1.8);
        data.twinkle[i * 3 + 1] = random() * Math.PI * 2;
        data.twinkle[i * 3 + 2] = hard ? 0.55 + random() * 0.4 : 0.1 + random() * 0.25;
        // white, with a tint towards blue or warm yellow
        const tint = random();
        const r = tint < 0.25 ? 0.75 + random() * 0.15 : tint > 0.85 ? 1 : 0.92;
        const b = tint < 0.25 ? 1 : tint > 0.85 ? 0.7 + random() * 0.15 : 0.95;
        data.color.set([r, 0.9 + random() * 0.08, b], i * 3);
    }
    return data;
}

/** Wraps v into 0..size. */
export const wrap = (v: number, size: number): number => ((v % size) + size) % size;

/**
 * A layer's new offset after the board camera moved `moved` game units: the board slid moved / zoom
 * pixels, the layer slides `depth` of that (in its own units: / scale), wrapped into the tile.
 */
export function panLayer(offset: { x: number; y: number }, layer: StarLayer, moved: { x: number; y: number }, zoom: number, tile: number): { x: number; y: number } {
    const units = layer.depth / (zoom * layerScale(layer, zoom));
    return { x: wrap(offset.x - moved.x * units, tile), y: wrap(offset.y - moved.y * units, tile) };
}

const VERTEX = /* glsl */ `
attribute vec4 look;      // size, brightness, glow, angle
attribute vec3 twinkle;   // rate, phase, depth
attribute vec3 color;
uniform vec2 offset;      // layer units, 0..tile
uniform float tile;       // layer units
uniform float scale;      // layer units -> CSS px
uniform vec2 halfScreen;  // CSS px
uniform vec2 rotation;    // cos, sin of the 3D view's yaw
uniform float shiftY;     // CSS px, the 3D view's tilt
uniform float time;       // seconds
varying vec3 vColor;
varying float vGlow;
varying float vAngle;
void main() {
    // the star's place in the tile, wrapped to the tile around the screen centre
    vec2 p = mod(position.xy * tile + offset + 0.5 * tile, tile) - 0.5 * tile;
    p *= scale;
    p = vec2(rotation.x * p.x - rotation.y * p.y, rotation.y * p.x + rotation.x * p.y);
    p.y -= shiftY;
    gl_Position = vec4(p / halfScreen, 0.0, 1.0);

    // a sine sharpened towards its top: long steady stretches, short dips
    float wave = 0.5 + 0.5 * sin(time * twinkle.x + twinkle.y);
    float brightness = look.y * (1.0 - twinkle.z * (1.0 - wave * wave * wave));
    vColor = color * brightness;
    vGlow = look.z;
    vAngle = look.w;
    gl_PointSize = look.x * (look.z > 0.5 ? 1.0 : mix(0.85, 1.15, wave));
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vGlow;
varying float vAngle;
void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = length(uv);
    if (r > 1.0) discard;
    float light;
    if (vGlow > 0.5) {
        // a small hot core, a soft halo and four thin rays
        vec2 q = vec2(cos(vAngle) * uv.x - sin(vAngle) * uv.y, sin(vAngle) * uv.x + cos(vAngle) * uv.y);
        float core = exp(-r * r * 220.0);
        float halo = exp(-r * 9.0) * 0.35;
        float rays = (exp(-abs(q.x) * 90.0) + exp(-abs(q.y) * 90.0)) * pow(1.0 - r, 3.0) * 0.6;
        light = core + halo + rays;
    } else {
        // a solid dot with a soft edge: at 2-4 px anything softer all but disappears
        light = smoothstep(1.0, 0.35, r);
    }
    gl_FragColor = vec4(vColor * light, light);
}`;

interface LayerState {
    layer: StarLayer;
    points: Points;
    material: ShaderMaterial;
    offset: Vector2;
}

/** What StarField reads from webglScene. */
interface BoardView {
    camera: { position: { x: number; y: number } };
    zoom: number;
    width: number;
    height: number;
    renderer?: { domElement?: HTMLElement; getPixelRatio?: () => number };
    view3D?: boolean;
    rig3D?: { yaw: number; tilt: number; camera?: PerspectiveCamera };
}

export class StarField {
    declare webglScene: ThreeObject;
    declare scene: Scene | null;
    declare camera: OrthographicCamera;
    declare renderer: WebGLRenderer | null;
    declare layers: LayerState[];
    declare lastCamera: { x: number; y: number } | null;
    declare lastKey: string;
    declare lastDraw: number;
    declare startTime: number;
    declare frame: number | null;
    /** The 3D view's sky (SkyDome.ts), made the first time the 3D view is drawn. */
    declare sky?: SkyDome;

    constructor(webglScene: ThreeObject) {
        this.webglScene = webglScene;
        this.scene = null;
        this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.renderer = null;
        this.layers = [];
        this.lastCamera = null;
        this.lastKey = '';
        this.lastDraw = 0;
        this.startTime = now();
        this.frame = null;

        this.create();
    }

    /** Builds the stars and the canvas. Without WebGL (or a board canvas to sit under) there is no starfield. */
    create(): this {
        this.cleanUp();
        const board = this.webglScene as BoardView;
        const boardCanvas = board.renderer?.domElement;
        if (!boardCanvas || !boardCanvas.parentElement) return this;
        let renderer: WebGLRenderer;
        try {
            renderer = new WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true });
        } catch {
            return this;
        }
        renderer.setClearColor(0x000000, 0);
        // Pixel ratio 1 even on Retina: a quarter of the memory and compositing; the stars are soft dots anyway.
        renderer.setPixelRatio(1);
        renderer.setSize(board.width, board.height);
        const canvas = renderer.domElement;
        canvas.className = 'starFieldCanvas';
        Object.assign(canvas.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
        // between the map picture (#background) and the board's container
        boardCanvas.parentElement.before(canvas);
        this.renderer = renderer;

        this.scene = new Scene();
        const random = seededRandom(Number(window.gamedata?.gameid) || 1);
        this.layers = STAR_LAYERS.map((layer, index) => {
            const stars = createStars(layer, random);
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(stars.position, 3));
            geometry.setAttribute('look', new Float32BufferAttribute(stars.look, 4));
            geometry.setAttribute('twinkle', new Float32BufferAttribute(stars.twinkle, 3));
            geometry.setAttribute('color', new Float32BufferAttribute(stars.color, 3));
            const tile = tileSize(layer);
            const material = new ShaderMaterial({
                uniforms: {
                    offset: { value: new Vector2(random() * tile, random() * tile) },
                    tile: { value: tile },
                    scale: { value: 1 },
                    halfScreen: { value: new Vector2(1, 1) },
                    rotation: { value: new Vector2(1, 0) },
                    shiftY: { value: 0 },
                    time: { value: 0 }
                },
                vertexShader: VERTEX,
                fragmentShader: FRAGMENT,
                transparent: true,
                depthTest: false,
                depthWrite: false,
                blending: AdditiveBlending,
                premultipliedAlpha: true // the shader writes light * colour: added as is (ONE, ONE)
            });
            const points = new Points(geometry, material);
            points.frustumCulled = false; // placed by the shader
            points.renderOrder = index;
            this.scene!.add(points);
            return { layer, points, material, offset: material.uniforms.offset!.value as Vector2 };
        });

        this.startTime = now();
        this.tick = this.tick.bind(this);
        this.frame = requestAnimationFrame(this.tick);
        return this;
    }

    cleanUp(): void {
        if (this.frame !== null) cancelAnimationFrame(this.frame);
        this.frame = null;
        for (const { points, material } of this.layers) {
            points.geometry.dispose();
            material.dispose();
        }
        this.layers = [];
        this.scene = null;
        this.sky?.dispose();
        this.sky = undefined;
        if (this.renderer) {
            this.renderer.domElement.remove();
            this.renderer.dispose();
            this.renderer = null;
        }
        this.lastCamera = null;
    }

    /** Called with each board frame: draws at once when the board camera moved. */
    render(): void {
        if (!this.renderer || !this.setShown(this.visible())) return;
        if (this.viewKey() !== this.lastKey) this.draw();
    }

    /** The steady twinkle loop: a frame every 1/TWINKLE_FPS s, sooner when the camera moved. */
    tick(): void {
        this.frame = requestAnimationFrame(this.tick);
        if (!this.setShown(this.visible())) return;
        if (now() - this.lastDraw >= 1000 / TWINKLE_FPS || this.viewKey() !== this.lastKey) this.draw();
    }

    /** Shown with the map picture, and as faded as it is (zoomed far out: backgroundOpacity); sets the canvas's opacity. */
    visible(): boolean {
        const zoom = (this.webglScene as BoardView | null)?.zoom;
        const opacity = typeof zoom === 'number' ? backgroundOpacity(zoom) : 1;
        const canvas = this.renderer?.domElement;
        if (canvas && canvas.style.opacity !== String(opacity)) canvas.style.opacity = String(opacity);
        return opacity > 0 && !isMapBackgroundOff();
    }

    /**
     * The stars go with the map picture: the background button (EwButtons.setBackground) or the OPTIONS
     * preference switching it off hides them too, and nothing is drawn while hidden. Returns `shown`.
     */
    setShown(shown: boolean): boolean {
        const canvas = this.renderer?.domElement;
        if (canvas && canvas.style.display !== (shown ? '' : 'none')) {
            canvas.style.display = shown ? '' : 'none';
            if (shown) this.lastKey = ''; // redraw at once
        }
        return shown;
    }

    /** Everything about the board view the stars follow. */
    viewKey(): string {
        const b = this.webglScene as BoardView;
        const rig = b.view3D ? b.rig3D : undefined;
        return [b.camera.position.x, b.camera.position.y, b.zoom, b.width, b.height, rig?.yaw ?? 0, rig?.tilt ?? 0].join();
    }

    /** Moves the layers with the board camera and draws them. */
    draw(): void {
        const renderer = this.renderer;
        if (!renderer || !this.scene) return;
        const b = this.webglScene as BoardView;
        const size = renderer.getSize(new Vector2());
        if (size.x !== b.width || size.y !== b.height) renderer.setSize(b.width, b.height);

        const camera = { x: b.camera.position.x, y: b.camera.position.y };
        const moved = this.lastCamera ? { x: camera.x - this.lastCamera.x, y: camera.y - this.lastCamera.y } : { x: 0, y: 0 };
        this.lastCamera = camera;
        const rig = b.view3D ? b.rig3D : undefined;
        const yaw = ((rig?.yaw ?? 0) * Math.PI) / 180;
        const time = (now() - this.startTime) / 1000;

        // 3D: the sky round the board, map picture included, instead of the flat layers
        if (rig?.camera) {
            this.sky ??= new SkyDome(Number(window.gamedata?.gameid) || 1, () => { this.lastKey = ''; });
            this.sky.setPicture(mapBackgroundUrl());
            // in a nebula, its gas is the sky; in an electromagnetic storm, the same gas in blues (as on the 2D board,
            // it goes with the map background)
            const rules = window.gamedata?.rules;
            this.sky.setNebula(isMapBackgroundOff() ? null : rules?.nebula ? getNebulaCanvas() : rules?.emStorm ? getStormCanvas() : null,
                !rules?.nebula && rules?.emStorm ? STORM_SKY_BRIGHTNESS : 1);
            this.sky.setLightning(Boolean(rules?.emStorm) && !isMapBackgroundOff());
            this.sky.render(renderer, rig.camera, b.height, time);
            this.lastKey = this.viewKey();
            this.lastDraw = now();
            return;
        }

        for (const state of this.layers) {
            const uniforms = state.material.uniforms;
            const scale = layerScale(state.layer, b.zoom);
            const tile = uniforms.tile!.value as number;
            const next = panLayer(state.offset, state.layer, moved, b.zoom, tile);
            state.offset.set(next.x, next.y);
            uniforms.scale!.value = scale;
            (uniforms.halfScreen!.value as Vector2).set(b.width / 2, b.height / 2);
            // the board turns clockwise on screen as yaw grows (y up here: a negative angle)
            (uniforms.rotation!.value as Vector2).set(Math.cos(yaw), -Math.sin(yaw));
            uniforms.shiftY!.value = (rig?.tilt ?? 0) * TILT_PIXELS_PER_DEGREE * (0.5 + state.layer.depth);
            uniforms.time!.value = time;
        }
        renderer.render(this.scene, this.camera);
        this.lastKey = this.viewKey();
        this.lastDraw = now();
    }
}

/** The map picture is switched off (the same test as BallisticIconContainer's full-board terrain). */
/** The map picture's (and the stars') opacity at a board zoom: fading out from zoom 6 to 7, so the tactical view is clear. */
export function backgroundOpacity(zoom: number): number {
    let alpha = zoom > 6 ? zoom - 6 : 0;
    if (alpha > 1) {
        alpha = 1;
    }
    return 1 - alpha;
}

export function isMapBackgroundOff(): boolean {
    const background = document.getElementById('background');
    return !!background && background.style.backgroundImage === 'none';
}

function now(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

legacyPrototype(StarField, ['create', 'cleanUp', 'render', 'tick', 'visible', 'setShown', 'viewKey', 'draw']);
