// Port of client/renderer/canvasHexGridRenderer.js (published as window.canvasHexGridRenderer). The
// old 2D-canvas hex grid, from before the WebGL renderer. game.php still loads it, but nothing
// constructs it; it is ported as it is. graphics and the bare `hexgrid` global (which no longer
// exists) are read at call time, so renderHexGridOnCanvas throws as the legacy one does.
//
// Not ported: the legacy file's private offsetHexgrid() and fadeHexgrid(). Nothing calls them (both
// only appear in comments). They stay in the legacy file's git history.
import { legacyBareGlobal, legacyPrototype } from '../legacyCompat';
import type { GameData } from '../types/gamedata';

type Ctx = CanvasRenderingContext2D;

/** The pre-WebGL hex grid object (no longer exists; the fields the renderer reads). */
interface LegacyHexgrid {
    hexlinecolor: string;
    hexlinewidth: number;
    hexWidth: () => number;
    hexHeight: () => number;
    hexlenght: number; // sic
}

/** The old deployment drawer (only drawDeploymentAreas is read). */
interface LegacyCanvasDeployment {
    drawDeploymentAreas(canvas: Ctx): void;
}

export class canvasHexGridRenderer {
    declare hexgrid: LegacyHexgrid;
    declare gamedata: GameData;
    declare graphics: Window['graphics'];
    declare deployment: LegacyCanvasDeployment;

    constructor(hexgrid: LegacyHexgrid, gamedata: GameData, graphics: Window['graphics'], deployment: LegacyCanvasDeployment) {
        this.hexgrid = hexgrid;
        this.gamedata = gamedata;
        this.graphics = graphics;
        this.deployment = deployment;
    }

    renderHexGridOnCanvas(canvasId: string): void {
        const canvas = window.graphics.getCanvas(canvasId) as Ctx; // TYPE-ODDITY: null for an unknown id, used unguarded

        canvas.save();
        window.graphics.clearCanvas(canvasId);

        if (this.gamedata.gamephase === -1) this.deployment.drawDeploymentAreas(canvas);

        canvas.fillStyle = this.hexgrid.hexlinecolor;
        canvas.strokeStyle = this.hexgrid.hexlinecolor;

        //fadeHexgrid(canvas, this.gamedata.zoom);

        canvas.lineWidth = this.hexgrid.hexlinewidth;

        drawHexGrid(canvas, this.graphics, this.gamedata, this.hexgrid.hexWidth, this.hexgrid.hexHeight, this.hexgrid.hexlenght);

        //offsetHexgrid(canvasId, gamedata.scrollOffset, this.hexgrid.hexWidth, this.hexgrid.hexHeight);

        canvas.restore();
    }
}

legacyPrototype(canvasHexGridRenderer, ['renderHexGridOnCanvas']);

function drawHexGrid(canvas: Ctx, graphics: Window['graphics'], gamedata: GameData, hexWidth: () => number, hexHeight: () => number, hexLength: number): void {

    const hl = hexLength * gamedata.zoom;
    const a = hl * 0.5;
    const b = hl * 0.8660254; //0.86602540378443864676372317075294

    // The legacy code reads the bare global `hexgrid` here, not the parameter (see the header).
    const horizontalCount = gamedata.gamewidth / legacyBareGlobal('hexgrid').hexWidth() + 2;
    const verticalCount = gamedata.gameheight / legacyBareGlobal('hexgrid').hexHeight() + 2;

    for (let v = 0; v <= verticalCount; v++) {
        for (let h = 0; h <= horizontalCount; h++) {

            let x, y;

            if ((v + gamedata.scroll.y) % 2 == 0) {
                x = h * b * 2;
            } else {
                x = h * b * 2 - b;
            }

            y = v * hl * 2 - a * v;

            x -= gamedata.scrollOffset.x + hexWidth();
            y -= gamedata.scrollOffset.y + hexHeight();

            if (v == 0 && h == 0) graphics.drawHexagon(canvas, x, y, hl, true, true, true); else if (v == 0 && h != 0) {
                graphics.drawHexagon(canvas, x, y, hl, false, true, true);
            } else if ((v + gamedata.scroll.y) % 2 == 0 && h == 0) graphics.drawHexagon(canvas, x, y, hl, true, false, false); else if (v != 0 && (v + gamedata.scroll.y) % 2 != 0 && h == 0) {
                graphics.drawHexagon(canvas, x, y, hl, true, true, false);
            } else {
                graphics.drawHexagon(canvas, x, y, hl, false, false, false);
            }

            canvas.font = 'italic 12px sans-serif';
            canvas.textBaseline = 'top';
            canvas.fillText(h + gamedata.scroll["x"] + "," + (v + gamedata.scroll["y"]), x + b, y + hl);
        }
    }
}
