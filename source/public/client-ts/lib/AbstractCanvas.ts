// Port of client/lib/AbstractCanvas.js (published as window.AbstractCanvas, a singleton).
import { legacyPrototype } from '../legacyCompat';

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

        canvas = canvas[0];
        return canvas;
    }
}

legacyPrototype(AbstractCanvas, ['create']);

export const abstractCanvas = new AbstractCanvas();
