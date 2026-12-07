// A second test gate (GATE_CONE_TEST): a funnel lying on its side above the board, five hexes east of
// the flat gate (gate3D.ts). Its inside walls burn with the same fire, rushing from the narrow end out to
// the mouth. Only the walls: no black hole down its throat. The bottom (the narrow end, CONE_BLACK of
// the length) is black, its tip closed by a black disc - seen only looking in at the mouth: the cone's
// outside writes depth (and nothing else), and the black is depth-tested against it.
//
// How it draws (webglScene.render, after the board and the flat gate): the fire is drawn into a picture
// of the wall unrolled (across: round the cone; up: from the tip to the mouth), CONE_PICTURE_W x
// CONE_PICTURE_H, every GATE_FRAME_MS; the cone's inside faces show it. Only the inside (BackSide): from
// outside the near wall is see-through and the far wall's fire shows through it. Not depth-tested, as the
// flat gate.
import {
    Group,
    BackSide, CircleGeometry, Color, CustomBlending, FrontSide, OneFactor, OneMinusSrcAlphaFactor, Vector2, type Object3D, CylinderGeometry, MeshBasicMaterial, LinearFilter, Mesh, NoBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RepeatWrapping,
    Scene, ShaderMaterial, Vector3, WebGLRenderTarget, type WebGLRenderer
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ModelBloom, type BloomSettings } from './modelBloom';
import { FIRE_COOL, FIRE_DEFINES, FIRE_GLSL, FIRE_HOT, fireUniforms, GATE_FRAME_MS } from './gate3D';

/** The cone test gate: shown in every game (false: none). */
export const GATE_CONE_TEST = true;
/** Its tip (game units): five hexes east of 0,0 (hexes are sqrt(3) x 50 apart that way). */
export const CONE_TIP_X = 5 * Math.sqrt(3) * 50;
export const CONE_TIP_Y = 0;
/** The cone's length, its mouth's and its tip's radius (game units), and its axis' height above the board (world units). */
export const CONE_LENGTH = 220;
export const CONE_MOUTH = 135;
export const CONE_TIP = 15;
export const CONE_HEIGHT = 33;
/** The cone's cross-section is an ellipse: its height (up from the board) this share of its width. */
export const CONE_FLATTEN = 0.5;
/** Tipped forward (its mouth down) this much (radians) from where its bottom edge is level with the board. */
export const CONE_FORWARD = 10 * Math.PI / 180;
/** The black bottom hidden from a look from outside (the outside's depth pass); false: seen from everywhere. */
export const CONE_HIDE_BLACK = false;
/** The cone tilts up toward its mouth by this much (radians): its bottom edge level with the board, less CONE_FORWARD. */
export const CONE_TILT = Math.atan((CONE_MOUTH - CONE_TIP) * CONE_FLATTEN / CONE_LENGTH) - CONE_FORWARD;
/** How far the fire reaches along the wall, from the tip to the mouth (in the flat gate's fire scales). */
export const CONE_FIRE_REACH = 3.0;
/** The bottom (narrow end) is black this far along the wall from the tip (share of the length); the fire starts at its edge. */
export const CONE_BLACK = 0.11;
/** The outer cone's solid white end reaches this far along (share of the length). */
export const CONE_WHITE = 0.075;
/** After the white, the outer cone is solid blue (CONE_BLUE_COLOUR) for this share of its length, then fades out over CONE_BLUE_FADE. */
export const CONE_BLUE = 0.2;
export const CONE_BLUE_FADE = 0.15;
export const CONE_BLUE_COLOUR: [number, number, number] = [0.2, 0.5, 1.0];
/** A cone gate's colours: its fire near the tip (hot) and out where it dies (cool), and the outer cone's solid band after the white tip. */
export interface ConeColours { hot: [number, number, number]; cool: [number, number, number]; band: [number, number, number] }
export const BLUE_CONE: ConeColours = { hot: FIRE_HOT, cool: FIRE_COOL, band: CONE_BLUE_COLOUR };
export const YELLOW_CONE: ConeColours = { hot: [1.0, 0.95, 0.7], cool: [1.0, 0.6, 0.1], band: [1.0, 0.75, 0.2] };
/** Soft edges on the inner cone's fire: it fades out where its surface is within this much (0..1, the cosine of the angle to the eye) of edge-on. Bigger: softer. */
export const CONE_EDGE_SOFT = 0.6;
/** The outer cone is drawn blurred (soft edges from outside): the blur's size, as a share of the mouth's radius on the screen. */
export const CONE_BLUR = 0.08;
/** The blur is worked out at this share of the screen's size. */
export const CONE_BLUR_RESOLUTION = 0.5;
/** The outer cone round it (fire and a solid white end, its outside only: it masks the black from outside): this many times as wide. */
export const CONE_OUTER = 1.08;
/** The outer cone comes to a point: it reaches this far (game units) past the inner one's tip, so it still holds it. */
export const CONE_OUTER_POINT = CONE_TIP * CONE_LENGTH / (CONE_MOUTH - CONE_TIP);
/** The outer cone's own bloom: strong (strength) and tight - its size set by levels (the blur sizes' weights, smallest first; see modelBloom.ts), radius 0. */
/** The inner cone's fire glows too, this share as bright in the bloom as the outer cone's. */
export const CONE_INNER_GLOW = 0.1;
export const CONE_BLOOM: BloomSettings = { strength: 0.5, radius: 0, threshold: 0, levels: [1.0, 0.35, 0.08, 0, 0] };
/** The wall picture's size (pixels): round the cone x tip to mouth. */
export const CONE_PICTURE_W = 512;
export const CONE_PICTURE_H = 256;

/** The wall picture: the quad fills it; x is round the cone, y from the tip (-1) to the mouth (1). */
const PICTURE_VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
    vLocal = position.xy;
}`;

const WALL_FRAGMENT = FIRE_GLSL + /* glsl */ `
uniform float reach;
void main() {
    float base = (vLocal.x * 0.5 + 0.5) * 6.2831853;            // round the cone
    float along = vLocal.y * 0.5 + 0.5;                          // tip 0 .. mouth 1
    // the thin bright ring at the tip
    vec3 colour = fireHot * exp(-pow((along - CONE_BLACK) / 0.03, 2.0)) * RING_GLOW;
    // the fire, rushing from the tip to the mouth
    float outward = (along - CONE_BLACK) * reach;
    vec3 tint = mix(fireHot, fireCool, clamp(along * 2.0, 0.0, 1.0));
    float fire = flameLayer(base, outward, 1.0, 1.0, 0.0)
               + flameLayer(base, outward, 0.65, 0.75, 17.3)
               + flameLayer(base, outward, 1.45, 1.3, 41.9);
    colour += tint * fire * FIRE_LAYER_SHARE * fireBrightness;
    colour *= 1.0 - smoothstep(0.7, 1.0, along);                // dying out at the mouth
    float light = min(1.0, max(colour.r, max(colour.g, colour.b)));
    gl_FragColor = vec4(min(colour, vec3(1.0)), light);         // premultiplied (see gate3D.ts)
}`;

/** Every cone layer: with the surface's normal and the way to the eye (view space), for the soft edges (SOFT_EDGE). */
const CONE_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main() {
    vec4 at = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * at;
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vView = isOrthographic ? vec3(0.0, 0.0, 1.0) : -at.xyz;
}`;
/** Soft edges: 0 where the surface is edge-on to the eye (the cone's outline), 1 from CONE_EDGE_SOFT on. */
const SOFT_EDGE = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
float softEdge() { return smoothstep(0.0, ${CONE_EDGE_SOFT.toFixed(3)}, abs(dot(normalize(vNormal), normalize(vView)))); }
`;
// CylinderGeometry: uv.y is 1 at its top (the tip), 0 at its bottom (the mouth)
const CONE_FRAGMENT = SOFT_EDGE + /* glsl */ `
uniform sampler2D picture;
uniform float gain;
varying vec2 vUv;
void main() {
    gl_FragColor = texture2D(picture, vec2(vUv.x, 1.0 - vUv.y)) * gain;
#ifdef SOFT
    gl_FragColor *= softEdge();
#endif
}`;
/** The outer cone's solid white tip (CONE_WHITE along), then solid blue fading out (CONE_BLUE, CONE_BLUE_FADE). */
const WHITE_FRAGMENT = /* glsl */ `
varying vec2 vUv;
void main() {
    float along = 1.0 - vUv.y;
    // the white tip, then solid blue for CONE_BLUE of the length, fading out over CONE_BLUE_FADE
    float white = 1.0 - smoothstep(CONE_WHITE - 0.015, CONE_WHITE + 0.005, along);
    float blue = 1.0 - smoothstep(CONE_WHITE + CONE_BLUE, CONE_WHITE + CONE_BLUE + CONE_BLUE_FADE, along);
    float alpha = max(white, blue);
    if (alpha <= 0.0) discard;
    gl_FragColor = vec4(mix(BLUE_COLOUR * blue, vec3(1.0), white), alpha); // premultiplied
}`;
/** The black bottom: opaque, fading out at its edge (premultiplied black). */
const BLACK_FRAGMENT = /* glsl */ `
varying vec2 vUv;
void main() {
    float along = 1.0 - vUv.y;
    float black = 1.0 - smoothstep(CONE_BLACK - 0.06, CONE_BLACK + 0.01, along);
    if (black <= 0.0) discard;
    gl_FragColor = vec4(0.0, 0.0, 0.0, black);
}`;

/** A 9-tap Gaussian blur along `direction` (texels apart), premultiplied colour. */
const BLUR_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D source;
uniform vec2 direction;
varying vec2 vUv;
void main() {
    vec4 sum = texture2D(source, vUv) * 0.2270270;
    sum += (texture2D(source, vUv + direction) + texture2D(source, vUv - direction)) * 0.1945946;
    sum += (texture2D(source, vUv + direction * 2.0) + texture2D(source, vUv - direction * 2.0)) * 0.1216216;
    sum += (texture2D(source, vUv + direction * 3.0) + texture2D(source, vUv - direction * 3.0)) * 0.0540541;
    sum += (texture2D(source, vUv + direction * 4.0) + texture2D(source, vUv - direction * 4.0)) * 0.0162162;
    gl_FragColor = sum;
}`;
function blurMaterial(over: boolean): ShaderMaterial {
    return new ShaderMaterial({
        vertexShader: BLUR_VERTEX, fragmentShader: BLUR_FRAGMENT,
        uniforms: { source: { value: null }, direction: { value: new Vector2() } },
        depthTest: false, depthWrite: false,
        ...(over
            ? { transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor }
            : { blending: NoBlending })
    });
}

export class GateCone3D {
    private readonly scene = new Scene();
    private readonly pictureScene = new Scene();
    private readonly wall: ShaderMaterial;
    private readonly material: ShaderMaterial;
    private readonly picture = new WebGLRenderTarget(CONE_PICTURE_W, CONE_PICTURE_H, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    private readonly tip: Vector3;
    private readonly mouth: Vector3;
    /** The cone, at its tip, tilted (CONE_TILT). */
    private readonly cone = new Group();
    private readonly point = new Vector3();
    private readonly start = performance.now();
    private drawn = -Infinity;
    /** The black disc closing the tip, facing the mouth (depth-tested: see the top). */
    private readonly capMaterial = new MeshBasicMaterial({ color: 0x000000, depthWrite: false });
    /** The cone's outside, depth only: it hides the black inside from a look from outside. */
    private readonly outsideMaterial = new MeshBasicMaterial({ colorWrite: false });
    /** The black bottom inside, depth-tested against the outside. */
    private readonly blackMaterial: ShaderMaterial;
    /** The outer cone (pointed): its fire and its white end. */
    private readonly outerFire: ShaderMaterial;
    private readonly outerWhite: ShaderMaterial;
    /** The outer cone's meshes: drawn into its bloom's glow picture (drawGlow), with the inner fire. */
    private readonly outerMeshes: Mesh[] = [];
    /** The inner cone's fire (dimmed in the glow picture). */
    private innerFire!: Mesh;
    /** The outer cone's bloom (modelBloom.ts), with its own settings. */
    private readonly bloom = new ModelBloom(CONE_BLOOM);
    /** The outer cone's blur: drawn into `sharp`, blurred across into `across`, then down over the frame. */
    private sharp: WebGLRenderTarget | null = null;
    private across: WebGLRenderTarget | null = null;
    private readonly blurAcross = new FullScreenQuad(blurMaterial(false));
    private readonly blurDown = new FullScreenQuad(blurMaterial(true));
    private readonly size = new Vector2();
    private readonly clearColour = new Color();
    private readonly edge = new Vector3();

    /** Its tip at x, y (game units), its mouth facing `heading` (radians round the board from east, +x), in its colours. */
    constructor(x = CONE_TIP_X, y = CONE_TIP_Y, colours: ConeColours = BLUE_CONE, heading = 0) {
        this.tip = new Vector3(x, y, CONE_HEIGHT);
        const reach = CONE_LENGTH * Math.cos(CONE_TILT);
        this.mouth = new Vector3(x + reach * Math.cos(heading), y + reach * Math.sin(heading), CONE_HEIGHT + CONE_LENGTH * Math.sin(CONE_TILT));
        this.picture.texture.wrapS = RepeatWrapping;
        this.wall = new ShaderMaterial({
            vertexShader: PICTURE_VERTEX, fragmentShader: WALL_FRAGMENT,
            uniforms: { ...fireUniforms(), fireHot: { value: colours.hot }, fireCool: { value: colours.cool }, reach: { value: CONE_FIRE_REACH } }, defines: { ...FIRE_DEFINES, CONE_BLACK: CONE_BLACK.toFixed(3) },
            blending: NoBlending, depthTest: false, depthWrite: false
        });
        const wallQuad = new Mesh(new PlaneGeometry(2, 2), this.wall);
        wallQuad.frustumCulled = false;
        this.pictureScene.add(wallQuad);

        this.material = new ShaderMaterial({
            vertexShader: CONE_VERTEX, fragmentShader: CONE_FRAGMENT,
            uniforms: { picture: { value: this.picture.texture }, gain: { value: 1 } }, defines: { SOFT: '' },
            side: BackSide, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true
        });
        this.blackMaterial = new ShaderMaterial({
            vertexShader: CONE_VERTEX, fragmentShader: BLACK_FRAGMENT, defines: { CONE_BLACK: CONE_BLACK.toFixed(3) },
            side: BackSide, transparent: true, depthTest: true, depthWrite: false, premultipliedAlpha: true
        });
        // one cone, drawn four times in this order (renderOrder; the board's depth is cleared first):
        // its outside (depth only), the cap and the black inside (both depth-tested against it: seen only
        // looking in at the mouth), then the fire inside, not depth-tested (seen through the outside, as before)
        // the cylinder's axis is y, its top the tip: turned a quarter round z, the tip points west (-x) and the mouth east
        const geometry = new CylinderGeometry(CONE_TIP, CONE_MOUTH, CONE_LENGTH, 64, 1, true);
        const passes: [ShaderMaterial | MeshBasicMaterial, number][] = [[this.outsideMaterial, 0], [this.blackMaterial, 2], [this.material, 3]]
            .filter(([material]) => CONE_HIDE_BLACK || material !== this.outsideMaterial) as [ShaderMaterial | MeshBasicMaterial, number][];
        for (const [material, order] of passes) {
            const cone = new Mesh(geometry, material);
            if (material === this.material) this.innerFire = cone;
            cone.rotation.z = Math.PI / 2;
            cone.scale.z = CONE_FLATTEN; // the cylinder's own z stays up
            cone.position.set(CONE_LENGTH / 2, 0, 0);
            cone.frustumCulled = false;
            cone.renderOrder = order;
            this.cone.add(cone);
        }
        // the outer cone, a little wider, its outside only (FrontSide), drawn after the inner one: the fire,
        // then the white end over it - from outside it covers the inner cone's black end; looking in at the
        // mouth its outside is not seen
        this.outerFire = new ShaderMaterial({
            vertexShader: CONE_VERTEX, fragmentShader: CONE_FRAGMENT,
            uniforms: { picture: { value: this.picture.texture }, gain: { value: 1 } },
            side: FrontSide, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true
        });
        this.outerWhite = new ShaderMaterial({
            vertexShader: CONE_VERTEX, fragmentShader: WHITE_FRAGMENT, defines: {
                CONE_WHITE: CONE_WHITE.toFixed(3), CONE_BLUE: CONE_BLUE.toFixed(3), CONE_BLUE_FADE: CONE_BLUE_FADE.toFixed(3),
                BLUE_COLOUR: `vec3(${colours.band.map((c) => c.toFixed(3)).join(', ')})`
            },
            side: FrontSide, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true
        });
        // pointed (top radius 0), from CONE_OUTER_POINT behind the inner tip to the mouth
        const outer = new CylinderGeometry(0, CONE_MOUTH * CONE_OUTER, CONE_LENGTH + CONE_OUTER_POINT, 64, 1, true);
        for (const [material, order] of [[this.outerFire, 4], [this.outerWhite, 5]] as const) {
            const cone = new Mesh(outer, material);
            this.outerMeshes.push(cone);
            cone.rotation.z = Math.PI / 2;
            cone.scale.z = CONE_FLATTEN;
            cone.position.set((CONE_LENGTH - CONE_OUTER_POINT) / 2, 0, 0);
            cone.frustumCulled = false;
            cone.renderOrder = order;
            this.cone.add(cone);
        }

        const cap = new Mesh(new CircleGeometry(CONE_TIP, 32), this.capMaterial);
        cap.rotation.y = Math.PI / 2; // across the cone's axis, its front to the mouth (+x)
        cap.position.set(0, 0, 0);
        cap.scale.x = CONE_FLATTEN; // the circle's own x is up once turned
        cap.frustumCulled = false;
        cap.renderOrder = 1;
        this.cone.add(cap);
        this.cone.position.set(x, y, CONE_HEIGHT);
        this.cone.rotation.order = 'ZYX'; // tilted in its own frame, then turned round the board
        this.cone.rotation.y = -CONE_TILT; // the mouth (+x) up
        this.cone.rotation.z = heading;
        this.scene.add(this.cone);
    }

    /** Into the bloom's glow picture (the render target already set): the outer cone, and the inner cone's fire dimmed (CONE_INNER_GLOW). */
    private drawGlow(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        const glowing = [...this.outerMeshes, this.innerFire];
        const hidden = this.cone.children.filter((child) => child.visible && !glowing.includes(child as Mesh));
        for (const child of hidden) child.visible = false;
        this.material.uniforms.gain!.value = CONE_INNER_GLOW;
        renderer.render(this.scene, camera);
        this.material.uniforms.gain!.value = 1;
        for (const child of hidden) child.visible = true;
    }

    /** Draws with only `meshes` of the cone shown. */
    private only(meshes: readonly Object3D[], draw: () => void): void {
        const hidden = this.cone.children.filter((child) => child.visible && !meshes.includes(child));
        for (const child of hidden) child.visible = false;
        draw();
        for (const child of hidden) child.visible = true;
    }

    /** The outer cone, blurred (CONE_BLUR), over the frame. */
    private renderBlurred(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        renderer.getDrawingBufferSize(this.size);
        const width = Math.max(1, Math.round(this.size.x * CONE_BLUR_RESOLUTION));
        const height = Math.max(1, Math.round(this.size.y * CONE_BLUR_RESOLUTION));
        if (!this.sharp || !this.across) {
            const options = { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
            this.sharp = new WebGLRenderTarget(width, height, options);
            this.across = new WebGLRenderTarget(width, height, options);
        } else if (this.sharp.width !== width || this.sharp.height !== height) {
            this.sharp.setSize(width, height);
            this.across.setSize(width, height);
        }
        // the blur's size: a share of the mouth's radius on the screen (in the blur's pixels), over its 4 taps each way
        const tip = this.point.copy(this.tip).project(camera);
        const side = this.edge.setFromMatrixColumn(camera.matrixWorld, 0).normalize().multiplyScalar(CONE_MOUTH).add(this.tip).project(camera);
        const mouthPixels = Math.hypot((side.x - tip.x) * 0.5 * width, (side.y - tip.y) * 0.5 * height);
        const tap = Math.min(8, mouthPixels * CONE_BLUR / 4);

        const previous = renderer.getRenderTarget();
        const clearAlpha = renderer.getClearAlpha();
        const clearColour = renderer.getClearColor(this.clearColour);
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(this.sharp);
        renderer.clear();
        this.only(this.outerMeshes, () => renderer.render(this.scene, camera));
        const across = this.blurAcross.material as ShaderMaterial;
        across.uniforms.source!.value = this.sharp.texture;
        (across.uniforms.direction!.value as Vector2).set(tap / width, 0);
        renderer.setRenderTarget(this.across);
        renderer.clear();
        this.blurAcross.render(renderer);
        const down = this.blurDown.material as ShaderMaterial;
        down.uniforms.source!.value = this.across.texture;
        (down.uniforms.direction!.value as Vector2).set(0, tap / height);
        renderer.setRenderTarget(previous);
        renderer.setClearColor(clearColour, clearAlpha);
        this.blurDown.render(renderer);
    }

    /** Whether the cone is (about) on the screen: its tip or its mouth in the view. */
    shown(camera: OrthographicCamera | PerspectiveCamera): boolean {
        camera.updateMatrixWorld();
        return [this.tip, this.mouth].some((at) => {
            const p = this.point.copy(at).project(camera);
            return p.z >= -1 && p.z <= 1 && Math.abs(p.x) <= 1.3 && Math.abs(p.y) <= 1.3;
        });
    }

    /** After the board is drawn: the cone over it (see the constructor). */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        if (!this.shown(camera)) return;
        const now = performance.now();
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        if (now - this.drawn >= GATE_FRAME_MS) {
            this.drawn = now;
            this.wall.uniforms.time!.value = (now - this.start) / 1000;
            const target = renderer.getRenderTarget();
            renderer.setRenderTarget(this.picture);
            renderer.render(this.pictureScene, camera);
            renderer.setRenderTarget(target);
        }
        renderer.clearDepth();
        // the inner cone, sharp; then the outer one, blurred
        this.only(this.cone.children.filter((child) => !this.outerMeshes.includes(child as Mesh)), () => renderer.render(this.scene, camera));
        this.renderBlurred(renderer, camera);
        // the outer cone's own bloom over it: a tight, strong glow (CONE_BLOOM)
        this.bloom.renderGlow(renderer, () => this.drawGlow(renderer, camera));
        renderer.autoClear = autoClear;
    }

    dispose(): void {
        this.wall.dispose();
        this.material.dispose();
        this.capMaterial.dispose();
        this.outsideMaterial.dispose();
        this.blackMaterial.dispose();
        this.outerFire.dispose();
        this.outerWhite.dispose();
        this.bloom.dispose();
        this.picture.dispose();
        this.sharp?.dispose();
        this.across?.dispose();
        this.blurAcross.dispose();
        this.blurDown.dispose();
    }
}
