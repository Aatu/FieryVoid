// Port of client/renderer/webglHexGridRenderer.js (published as window.webglHexGridRenderer). Draws
// the hex grid as one textured plane behind everything, plus the game-space box, and fades the
// grid with zoom. THREE, HexagonMath, HexagonTexture, BoxSprite and gamedata are read from window
// at call time.
//
// Not ported: the legacy file's private debug(), debug2(), buildHexagonGeomatry() and
// getCenteredHexagonPoints(). Nothing calls them (debug helpers for drawing hexagon outlines), and
// debug()/debug2() would throw anyway, assigning to the undeclared `x`/`y` in strict mode. They
// stay in the legacy file's git history.
import type { Mesh, MeshBasicMaterial, Scene } from 'three';
import { legacyPrototype } from '../legacyCompat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const HEX_COUNT_WIDTH = 199;
const HEX_COUNT_HEIGHT = 199;
const HEX_LINE_COLOR = "rgba(255,255,255,255)";
const HEX_FILL_COLOR = "rgba(0,0,0,0)";
const HEX_LINE_WIDTH = 20;
const HEX_CANVAS_SIZE = 1024;
const HEX_OPACITY = 0.2;
const HEX_MAX_OPACITY = 0.3;

export class webglHexGridRenderer {
    declare graphics: Any;
    declare material: MeshBasicMaterial | null;
    declare mesh: Mesh | null;
    declare minZoom: number;
    declare maxZoom: number;
    declare hexSize: number;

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

        const width = getGeometryWidth();
        const height = getGeometryHeight();

        const texture = window.HexagonTexture.getHexGridTexture(HEX_CANVAS_SIZE, HEX_COUNT_WIDTH, HEX_COUNT_HEIGHT, HEX_LINE_COLOR, HEX_FILL_COLOR, HEX_LINE_WIDTH);

        const geometry = new THREE.PlaneGeometry(width, height, 1, 1);
        this.material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: HEX_OPACITY });
        this.mesh = new THREE.Mesh(geometry, this.material);
        this.mesh.position.x += window.HexagonMath.getHexB() / 2;
        this.mesh.position.z = -500; // Render behind everything else
        scene.add(this.mesh);

        drawGameSpace(scene);
    }

    onZoom(zoom: number): void {

        // null before renderHexGrid: setting opacity then throws, as legacy (onZoom only runs after the grid is drawn)
        if (zoom > 1) {
            (this.material as MeshBasicMaterial).opacity = (HEX_MAX_OPACITY - HEX_OPACITY) * ((zoom - 1) / (this.maxZoom - 1)) + HEX_OPACITY;
        } else {
            (this.material as MeshBasicMaterial).opacity = zoom * HEX_OPACITY;
        }
    }
}

legacyPrototype(webglHexGridRenderer, ['renderHexGrid', 'onZoom']);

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

function getGeometryWidth(): number {
    return window.HexagonMath.getGridWidth(HEX_COUNT_WIDTH);
}

function getGeometryHeight(): number {
    return window.HexagonMath.getGridHeight(HEX_COUNT_HEIGHT);
}
