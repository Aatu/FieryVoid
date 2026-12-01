// Port of client/renderer/canvasHexGridRenderer.js (published as window.canvasHexGridRenderer). The
// old 2D-canvas hex grid, from before the WebGL renderer. game.php still loads it, but nothing
// constructs it; it is ported as it is. graphics and the bare `hexgrid` global (which no longer
// exists) are read at call time, so renderHexGridOnCanvas throws as the legacy one does.
//
// Not ported: the legacy file's private offsetHexgrid() and fadeHexgrid(). Nothing calls them (both
// only appear in comments). They stay in the legacy file's git history.
import { legacyBareGlobal, legacyPrototype } from '../legacyCompat';
import type { GameData } from '../types/gamedata';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export class canvasHexGridRenderer {
    declare hexgrid: Any;
    declare gamedata: Any;
    declare graphics: Any;
    declare deployment: Any;

    constructor(hexgrid: Any, gamedata: GameData, graphics: Any, deployment: Any) {
        this.hexgrid = hexgrid;
        this.gamedata = gamedata;
        this.graphics = graphics;
        this.deployment = deployment;
    }

    renderHexGridOnCanvas(canvasId: Any): void {
        const canvas: Any = window.graphics.getCanvas(canvasId);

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

function drawHexGrid(canvas: Any, graphics: Any, gamedata: GameData, hexWidth: Any, hexHeight: Any, hexLength: Any): void {

    const hl = hexLength * gamedata.zoom;
    const a = hl * 0.5;
    const b = hl * 0.8660254; //0.86602540378443864676372317075294

    // The legacy code reads the bare global `hexgrid` here, not the parameter (see the header).
    const horizontalCount = gamedata.gamewidth / (legacyBareGlobal('hexgrid') as Any).hexWidth() + 2;
    const verticalCount = gamedata.gameheight / (legacyBareGlobal('hexgrid') as Any).hexHeight() + 2;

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
