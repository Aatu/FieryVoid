// Port of client/renderer/webglHexGridRenderer.js (published as window.webglHexGridRenderer). Draws
// the hex grid as one plane behind everything, plus the game-space box, and fades the grid with
// zoom. THREE, HexagonMath, BoxSprite and gamedata are read from window at call time.
//
// TS only (3d-renderer): the plane's shader draws the hex lines itself (HEX_GRID_FRAGMENT), one
// pixel wide and antialiased at any zoom, as the ship editor's line grid; legacy drew a canvas
// texture of the grid, blurred by the stretch. The smaller the hexes on screen (zoomed out, or far
// off in the tilted 3D view), the fainter the lines, so the grid does not crowd the view or shimmer.
//
// Not ported: the legacy file's private debug(), debug2(), buildHexagonGeomatry() and
// getCenteredHexagonPoints(). Nothing calls them (debug helpers for drawing hexagon outlines), and
// debug()/debug2() would throw anyway, assigning to the undeclared `x`/`y` in strict mode. They
// stay in the legacy file's git history.
import type { Mesh, Scene, ShaderMaterial } from 'three';
import { legacyPrototype } from '../legacyCompat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// Endless grid (TS only; legacy: 199 x 199). The plane follows the camera in whole texture tiles
// (followCamera), so panning never reaches an edge, and it is ~400,000 units across, so the tilted 3D
// camera does not see one either. The count must stay 199 + 4k: the grid is centred, and only then do
// its hex lines fall where the 199-hex grid's did (tests/client/fixes.endlessHexGrid.test.ts).
const HEX_COUNT_WIDTH = 4599;
const HEX_COUNT_HEIGHT = 4599;
/** Line width in device pixels. */
const HEX_LINE_PIXELS = 1;
const HEX_OPACITY = 0.2;
const HEX_MAX_OPACITY = 0.3;

export class webglHexGridRenderer {
    declare graphics: Any;
    declare material: ShaderMaterial | null;
    declare mesh: Mesh | null;
    declare minZoom: number;
    declare maxZoom: number;
    declare hexSize: number;
    /** Hexes across the grid plane; HEX_COUNT_WIDTH/HEIGHT unless set (the comparison tests set legacy's 199). */
    declare gridHexCount?: number;

    constructor(graphics: Any) {
        this.graphics = graphics;
        this.material = null;
        this.mesh = null;
        this.minZoom = 0;
        this.maxZoom = 0;
        this.hexSize = 128;
    }

    renderHexGrid(scene: Scene, minZoom: number, maxZoom: number): void {
        const THREE = window.THREE;
        this.minZoom = minZoom;
        this.maxZoom = maxZoom;

        const countWidth = this.gridHexCount ?? HEX_COUNT_WIDTH;
        const countHeight = this.gridHexCount ?? HEX_COUNT_HEIGHT;
        const width = window.HexagonMath.getGridWidth(countWidth);
        const height = window.HexagonMath.getGridHeight(countHeight);

        const geometry = new THREE.PlaneGeometry(width, height, 1, 1);
        this.material = hexGridMaterial(window.Config.HEX_SIZE);
        this.mesh = new THREE.Mesh(geometry, this.material);
        this.mesh.position.x += window.HexagonMath.getHexB() / 2;
        this.mesh.position.z = -500; // Render behind everything else
        // ...but in 3D after the models, depth-tested: a moon sunk to the board has the grid cut through it (drawOrder.ts)
        this.mesh.userData.throughModels3D = true;
        scene.add(this.mesh);

        drawGameSpace(scene);
    }

    /**
     * Centres the grid plane on the camera's look-at point, moved only in whole texture tiles (2 hex
     * widths by 2 hex rows) from where renderHexGrid put it, so every hex line stays where it was.
     */
    followCamera(target: { x: number; y: number }): void {
        if (!this.mesh) return;
        const tile = gridTile();
        const baseX = window.HexagonMath.getHexB() / 2;
        this.mesh.position.x = baseX + Math.round((target.x - baseX) / tile.width) * tile.width;
        this.mesh.position.y = Math.round(target.y / tile.height) * tile.height;
    }

    onZoom(zoom: number): void {

        // null before renderHexGrid: setting opacity then throws, as legacy (onZoom only runs after the grid is drawn)
        if (zoom > 1) {
            (this.material as ShaderMaterial).opacity = (HEX_MAX_OPACITY - HEX_OPACITY) * ((zoom - 1) / (this.maxZoom - 1)) + HEX_OPACITY;
        } else {
            (this.material as ShaderMaterial).opacity = zoom * HEX_OPACITY;
        }
    }
}

legacyPrototype(webglHexGridRenderer, ['renderHexGrid', 'followCamera', 'onZoom']);

const HEX_GRID_VERTEX = /* glsl */ `
varying vec2 vBoard;
void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vBoard = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
}`;

// hexEdgeDistance's sums, per pixel: the hex lines are where the distance is 0.
const HEX_GRID_FRAGMENT = /* glsl */ `
uniform float hexSize;
uniform float opacity;
uniform float linePixels;
varying vec2 vBoard;
void main() {
    float q = (sqrt(3.0) / 3.0 * vBoard.x - vBoard.y / 3.0) / hexSize;
    float r = 2.0 / 3.0 * vBoard.y / hexSize;
    vec3 cube = vec3(q, -q - r, r);
    vec3 rounded = floor(cube + 0.5);
    vec3 diff = abs(rounded - cube);
    if (diff.x > diff.y && diff.x > diff.z) rounded.x = -rounded.y - rounded.z;
    else if (diff.y > diff.z) rounded.y = -rounded.x - rounded.z;
    else rounded.z = -rounded.x - rounded.y;
    vec2 centre = vec2(hexSize * sqrt(3.0) * (rounded.x + rounded.z / 2.0), hexSize * 1.5 * rounded.z);
    vec2 d = vBoard - centre;
    float across = max(abs(d.x), max(abs(0.5 * d.x + 0.8660254 * d.y), abs(-0.5 * d.x + 0.8660254 * d.y)));
    float edge = hexSize * 0.8660254 - across;
    // board units per pixel here (one pixel's side, averaged over the screen's two directions)
    vec2 dx = dFdx(vBoard);
    vec2 dy = dFdy(vBoard);
    float perPixel = sqrt(0.5 * (dot(dx, dx) + dot(dy, dy)));
    // the line is linePixels wide in all, half on each hex's side of the edge
    float line = clamp(0.5 * linePixels + 0.5 - edge / perPixel, 0.0, 1.0);
    // the smaller the hexes on screen, the fainter: dimmer below 60 pixels, gone below 3
    float hexPixels = hexSize / perPixel;
    float crowd = smoothstep(3.0, 12.0, hexPixels) * mix(0.4, 1.0, smoothstep(12.0, 60.0, hexPixels));
    gl_FragColor = vec4(1.0, 1.0, 1.0, opacity * line * crowd);
}`;

/** The grid plane's material: hex lines drawn by the shader; opacity as a MeshBasicMaterial's. */
function hexGridMaterial(hexSize: number): ShaderMaterial {
    const material: ShaderMaterial = new window.THREE.ShaderMaterial({
        vertexShader: HEX_GRID_VERTEX,
        fragmentShader: HEX_GRID_FRAGMENT,
        uniforms: { hexSize: { value: hexSize }, opacity: { value: HEX_OPACITY }, linePixels: { value: HEX_LINE_PIXELS } },
        transparent: true,
        depthWrite: false
    });
    material.opacity = HEX_OPACITY;
    // WebGL 1 (threeWebgl1.ts, three r162): dFdx/dFdy need OES_standard_derivatives; WebGL 2 has them built in
    // and the latest three no longer knows the flag
    if (window.fvWebgl1) (material.extensions as unknown as { derivatives: boolean }).derivatives = true;
    material.onBeforeRender = () => { material.uniforms.opacity!.value = material.opacity; };
    return material;
}

/**
 * The shader's distance from a board point to the nearest hex line (pointy-topped hexes of `size`,
 * a hex centred on 0,0 as coordinateConverter.fromHexToGame lays them out): 0 on a line, the
 * apothem at a hex centre.
 */
export function hexEdgeDistance(x: number, y: number, size: number): number {
    const q = (Math.sqrt(3) / 3 * x - y / 3) / size;
    const r = 2 / 3 * y / size;
    const cube = [q, -q - r, r];
    const rounded = cube.map((c) => Math.floor(c + 0.5));
    const diff = rounded.map((c, i) => Math.abs(c - cube[i]!));
    if (diff[0]! > diff[1]! && diff[0]! > diff[2]!) rounded[0] = -rounded[1]! - rounded[2]!;
    else if (diff[1]! > diff[2]!) rounded[1] = -rounded[0]! - rounded[2]!;
    else rounded[2] = -rounded[0]! - rounded[1]!;
    const dx = x - size * Math.sqrt(3) * (rounded[0]! + rounded[2]! / 2);
    const dy = y - size * 1.5 * rounded[2]!;
    const h = Math.sqrt(3) / 2;
    const across = Math.max(Math.abs(dx), Math.abs(0.5 * dx + h * dy), Math.abs(-0.5 * dx + h * dy));
    return size * h - across;
}

/** One tile of the grid texture, in game units: 2 hex widths by 2 hex rows. */
export function gridTile(): { width: number; height: number } {
    return { width: 2 * window.HexagonMath.getHexWidth(), height: 2 * window.HexagonMath.getHexRowHeight() };
}

function drawGameSpace(scene: Scene): void {
    const gamespace = window.gamedata.gamespace;

    if (!gamespace) {
        return;
    }

    const width = parseInt(gamespace.substr(0, gamespace.indexOf("x")));
    const height = parseInt(gamespace.substr(gamespace.indexOf("x") + 1));

    if (width == -1 || height == -1) {
        return;
    }

    const size = {
        width: window.HexagonMath.getHexWidth() * width,
        height: window.HexagonMath.getHexRowHeight() * height
    };

    const position = {
        x: width % 2 == 0 ? -window.HexagonMath.getHexWidth() / 2 : 0,
        y: 0
    };

    const sprite = new window.BoxSprite(size, 10, -500, new window.THREE.Color(1, 1, 1), 0.5);

    sprite.setPosition(position);
    scene.add(sprite.mesh);
}

