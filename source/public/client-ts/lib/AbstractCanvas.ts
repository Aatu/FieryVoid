// Port of client/lib/AbstractCanvas.js (published as window.AbstractCanvas, a singleton).
import { legacyPrototype } from '../legacyCompat';
import { firstElement } from '../model/accessors';

export class AbstractCanvas {
    create(width: number, height: number, debug?: boolean): HTMLCanvasElement {
        const $ = window.$;
        let canvas = $('<canvas width="' + width + '" height="' + height + '"></canvas>').css({
            position: 'absolute',
            top: '100px',
            right: '100px',
            border: '1px solid red',
            zIndex: 1000,
            backgroundColor: 'black' //'transparent'
            //,display: 'none'
        });
        if (debug) {
            $(document.body).append(canvas);
        }

        return firstElement(canvas) as HTMLCanvasElement; //was `canvas = canvas[0]; return canvas;` (the variable changed kind)
    }
}

legacyPrototype(AbstractCanvas, ['create']);

export const abstractCanvas = new AbstractCanvas();
