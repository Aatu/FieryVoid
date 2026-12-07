// A second test gate (GATE_CONE_TEST): a funnel lying on its side above the board, five hexes east of
// the flat gate (gate3D.ts). Its inside walls burn with the same fire, rushing from the narrow end out to
// the mouth; down its throat, near the tip, sits a small flat gate facing the mouth: the black hole, seen
// only looking into the cone (a black disc writes depth there, so the walls behind it are hidden, and the
// hole is one-sided: from above or behind it is edge-on or not drawn).
//
// How it draws (webglScene.render, after the board and the flat gate): the fire is drawn into a picture
// of the wall unrolled (across: round the cone; up: from the tip to the mouth), CONE_PICTURE_W x
// CONE_PICTURE_H, every GATE_FRAME_MS; the cone's inside faces show it. Only the inside (BackSide): from
// outside the near wall is see-through and the far wall's fire shows through it. Not depth-tested, as the
// flat gate.
import {
    BackSide, CircleGeometry, CylinderGeometry, MeshBasicMaterial, LinearFilter, Mesh, NoBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RepeatWrapping,
    Scene, ShaderMaterial, Vector3, WebGLRenderTarget, type WebGLRenderer
} from 'three';
import { FIRE_DEFINES, FIRE_GLSL, fireUniforms, Gate3D, GATE_FRAME_MS, GATE_HORIZON } from './gate3D';

/** The cone test gate: shown in every game (false: none). */
export const GATE_CONE_TEST = true;
/** Its tip, the black hole (game units): five hexes east of 0,0 (hexes are sqrt(3) x 50 apart that way). */
export const CONE_TIP_X = 5 * Math.sqrt(3) * 50;
export const CONE_TIP_Y = 0;
/** The cone's length, its mouth's and its tip's radius (game units), and its axis' height above the board (world units). */
export const CONE_LENGTH = 220;
export const CONE_MOUTH = 90;
export const CONE_TIP = 10;
export const CONE_HEIGHT = 100;
/** The black hole down the throat: its radius (game units); it sits where the cone is as wide as its fire (0.8 of it). */
export const CONE_HOLE_RADIUS = 45;
export const CONE_HOLE_DEPTH = (0.8 * CONE_HOLE_RADIUS - CONE_TIP) / (CONE_MOUTH - CONE_TIP) * CONE_LENGTH;
/** How far the fire reaches along the wall, from the tip to the mouth (in the flat gate's fire scales). */
export const CONE_FIRE_REACH = 3.0;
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
    vec3 colour = fireHot * exp(-pow(along / 0.03, 2.0)) * RING_GLOW;
    // the fire, rushing from the tip to the mouth
    float outward = along * reach;
    vec3 tint = mix(fireHot, fireCool, clamp(along * 2.0, 0.0, 1.0));
    float fire = flameLayer(base, outward, 1.0, 1.0, 0.0)
               + flameLayer(base, outward, 0.65, 0.75, 17.3)
               + flameLayer(base, outward, 1.45, 1.3, 41.9);
    colour += tint * fire * FIRE_LAYER_SHARE * fireBrightness;
    colour *= 1.0 - smoothstep(0.7, 1.0, along);                // dying out at the mouth
    float light = min(1.0, max(colour.r, max(colour.g, colour.b)));
    gl_FragColor = vec4(min(colour, vec3(1.0)), light);         // premultiplied (see gate3D.ts)
}`;

const CONE_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vUv = uv;
}`;
// CylinderGeometry: uv.y is 1 at its top (the tip), 0 at its bottom (the mouth)
const CONE_FRAGMENT = /* glsl */ `
uniform sampler2D picture;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(picture, vec2(vUv.x, 1.0 - vUv.y)); }`;

export class GateCone3D {
    private readonly scene = new Scene();
    private readonly pictureScene = new Scene();
    private readonly wall: ShaderMaterial;
    private readonly material: ShaderMaterial;
    private readonly picture = new WebGLRenderTarget(CONE_PICTURE_W, CONE_PICTURE_H, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    private readonly hole = new Gate3D(CONE_TIP_X + CONE_HOLE_DEPTH, CONE_TIP_Y, CONE_HEIGHT, CONE_HOLE_RADIUS, true);
    /** The hole's black middle, depth only: the walls behind it are hidden. */
    private readonly depthScene = new Scene();
    private readonly blackMaterial = new MeshBasicMaterial({ colorWrite: false });
    private readonly tip = new Vector3(CONE_TIP_X, CONE_TIP_Y, CONE_HEIGHT);
    private readonly mouth = new Vector3(CONE_TIP_X + CONE_LENGTH, CONE_TIP_Y, CONE_HEIGHT);
    private readonly point = new Vector3();
    private readonly start = performance.now();
    private drawn = -Infinity;

    constructor() {
        this.picture.texture.wrapS = RepeatWrapping;
        this.wall = new ShaderMaterial({
            vertexShader: PICTURE_VERTEX, fragmentShader: WALL_FRAGMENT,
            uniforms: { ...fireUniforms(), reach: { value: CONE_FIRE_REACH } }, defines: FIRE_DEFINES,
            blending: NoBlending, depthTest: false, depthWrite: false
        });
        const wallQuad = new Mesh(new PlaneGeometry(2, 2), this.wall);
        wallQuad.frustumCulled = false;
        this.pictureScene.add(wallQuad);

        this.material = new ShaderMaterial({
            vertexShader: CONE_VERTEX, fragmentShader: CONE_FRAGMENT,
            uniforms: { picture: { value: this.picture.texture } },
            side: BackSide, transparent: true, depthTest: true, depthWrite: false, premultipliedAlpha: true
        });
        // the cylinder's axis is y, its top the tip: turned a quarter round z, the tip points west (-x) and the mouth east
        const cone = new Mesh(new CylinderGeometry(CONE_TIP, CONE_MOUTH, CONE_LENGTH, 64, 1, true), this.material);
        cone.rotation.z = Math.PI / 2;
        cone.position.set(CONE_TIP_X + CONE_LENGTH / 2, CONE_TIP_Y, CONE_HEIGHT);
        cone.frustumCulled = false;
        this.scene.add(cone);

        const black = new Mesh(new CircleGeometry(GATE_HORIZON * CONE_HOLE_RADIUS, 48), this.blackMaterial);
        black.rotation.y = Math.PI / 2; // facing the mouth (+x), as the hole
        black.position.set(CONE_TIP_X + CONE_HOLE_DEPTH, CONE_TIP_Y, CONE_HEIGHT);
        black.frustumCulled = false;
        this.depthScene.add(black);
    }

    /** Whether the cone is (about) on the screen: its tip or its mouth in the view. */
    shown(camera: OrthographicCamera | PerspectiveCamera): boolean {
        camera.updateMatrixWorld();
        return [this.tip, this.mouth].some((at) => {
            const p = this.point.copy(at).project(camera);
            return p.z >= -1 && p.z <= 1 && Math.abs(p.x) <= 1.3 && Math.abs(p.y) <= 1.3;
        });
    }

    /** After the board is drawn: the hole's black middle (depth only; the board's depth cleared first), the hole, then the burning walls, hidden behind the black middle. */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        if (!this.shown(camera)) return;
        const now = performance.now();
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(this.depthScene, camera);
        this.hole.render(renderer, camera);
        renderer.autoClear = false;
        if (now - this.drawn >= GATE_FRAME_MS) {
            this.drawn = now;
            this.wall.uniforms.time!.value = (now - this.start) / 1000;
            const target = renderer.getRenderTarget();
            renderer.setRenderTarget(this.picture);
            renderer.render(this.pictureScene, camera);
            renderer.setRenderTarget(target);
        }
        renderer.render(this.scene, camera);
        renderer.autoClear = autoClear;
    }

    dispose(): void {
        this.hole.dispose();
        this.blackMaterial.dispose();
        this.wall.dispose();
        this.material.dispose();
        this.picture.dispose();
    }
}
