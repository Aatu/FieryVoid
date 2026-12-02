// Port of client/renderer/webglZooming.js (published as window.webglZooming). A singleton game.php
// still loads but nothing uses: webglScene zooms the camera itself. Ported as it is;
// dispatchZoom() calls this.dispatcher.dispatch, and nothing sets this.dispatcher, so it throws as
// the legacy one does.
import { legacyPrototype } from '../legacyCompat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The old mouse-wheel events: DOMMouseScroll's `detail`, mousewheel's non-standard `wheelDelta`, the IE flags. */
type LegacyWheelEvent = WheelEvent & { wheelDelta: number; cancel?: boolean };

class Zooming {
    declare wheeltimer: number | null; // only ever null
    declare wheelzoom: number;
    declare zoominprogress: boolean;
    declare zoom: number;
    declare zoomTarget: number | null;
    declare element: JQuery<HTMLElement>; // TYPE-ODDITY: null until init sets it
    // Never set (see the header).
    declare dispatcher: { dispatch(event: { name: string; zoom: number; oldZoom: number }): void };

    constructor() {
        this.wheeltimer = null;
        this.wheelzoom = 0;
        this.zoominprogress = false;
        this.zoom = 1;
        this.zoomTarget = null;

        this.element = null as unknown as JQuery<HTMLElement>; // see the field
    }

    getCurrentZoom(): number {
        return this.zoom;
    }

    init(element: JQuery<HTMLElement>): void {
        this.element = element;
        this.bindEvent(element);
        this.animate();
    }

    animate(): void {
        requestAnimationFrame(this.animate.bind(this));
        if (this.zoomTarget && this.zoomTarget != this.zoom) {
            const change = this.zoomTarget - this.zoom;
            if (Math.abs(change) < 0.00001 || this.zoomTarget == 1 && Math.abs(change) < 0.01) {
                this.dispatchZoom(this.zoomTarget);
            } else {
                this.dispatchZoom(this.zoom + change * 0.1);
            }
        }
    }

    mouseWheel(e: LegacyWheelEvent): boolean {
        e = e ? e : window.event as LegacyWheelEvent;
        const wheelData = e.detail ? e.detail * -1 : e.wheelDelta / 40;

        let step = 0;
        if (wheelData < 0) step = -1; else step = 1;

        const offsetLeft = (this.element[0] as HTMLElement).offsetLeft; // TYPE-ODDITY: throws on an empty set, as legacy
        const offsetTop = (this.element[0] as HTMLElement).offsetTop;

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const x = e.pageX - offsetLeft;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const y = e.pageY - offsetTop;

        this.changeZoom(step);
        return this.cancelEvent(e);
    }

    changeZoom(zoom: number): void {
        zoom *= 0.5;
        if (zoom < -0.5) zoom = -0.5;

        this.zoominprogress = false;
        let newzoom = this.zoom + this.zoom * zoom;

        //console.log(zoom);


        if (newzoom < 0.01) newzoom = 0.01;

        if (newzoom > 1) newzoom = 1;

        //newzoom = parseFloat(newzoom.toFixed(2));
        //console.log("zoom to: " + newzoom);
        this.zoomTarget = newzoom;
    }

    dispatchZoom(zoom: number): void {
        const oldZoom = this.zoom;
        this.zoom = zoom;

        this.dispatcher.dispatch({
            name: "ZoomEvent",
            zoom: zoom,
            oldZoom: oldZoom
        });
    }

    bindEvent(element: Any): void { // TYPE-ODDITY: a jQuery object, reassigned to its DOM element
        element = element.get(0);

        const o = this;
        const callback = function callback(event: LegacyWheelEvent) {
            o.mouseWheel.call(o, event);
        };

        if (element.addEventListener) {
            element.addEventListener('DOMMouseScroll', callback, false);
            element.addEventListener('mousewheel', callback, false);
        }
    }

    cancelEvent(e: LegacyWheelEvent): boolean {
        e = e ? e : window.event as LegacyWheelEvent;
        if (e.stopPropagation) e.stopPropagation();
        if (e.preventDefault) e.preventDefault();
        e.cancelBubble = true;
        e.cancel = true;
        e.returnValue = false;
        return false;
    }
}

legacyPrototype(Zooming, ['getCurrentZoom', 'init', 'animate', 'mouseWheel', 'changeZoom', 'dispatchZoom', 'bindEvent', 'cancelEvent']);

export type WebglZooming = Zooming;

export function createWebglZooming(): Zooming {
    return new Zooming();
}
