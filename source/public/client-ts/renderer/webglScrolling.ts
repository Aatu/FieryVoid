// Port of client/renderer/webglScrolling.js (published as window.webglSrcolling, typo included).
// A singleton game.php still loads but nothing uses: webglScene scrolls the camera itself. Ported as
// it is; scrollTo() calls this.dispatch, which nothing defines, so it throws as the legacy one does.
import { legacyPrototype } from '../legacyCompat';
import type { Point } from '../types/geometry';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

class Scrolling {
    declare position: { x: number; y: number };
    declare scrollingSpeed: number;
    declare zoom: number;
    // Never defined (see the header).
    declare dispatch: Any;

    constructor() {
        this.position = { x: 0, y: 0 };
        this.scrollingSpeed = 1;
        this.zoom = 1;
    }

    getCurrentPosition(): { x: number; y: number } {
        return this.position;
    }

    onZoom(event: Any): void {
        if (event.zoom) this.zoom = event.zoom;
    }

    getScrollingSpeed(): number {
        return this.scrollingSpeed * (1 / this.zoom);
    }

    scroll(payload: Any): void {
        if (payload.stopped) return;

        if (payload.capture) {
            payload.capture(this.scroll.bind(this));
            return;
        }

        if (payload.release) return;

        this.position.x -= payload.delta.game.x;
        this.position.y += payload.delta.game.y;
    }

    scrollTo(pos: Point): void {
        this.position.x = pos.x;
        this.position.y = pos.y;

        this.dispatch(this.position);
    }
}

legacyPrototype(Scrolling, ['getCurrentPosition', 'onZoom', 'getScrollingSpeed', 'scroll', 'scrollTo']);

export type WebglScrolling = Scrolling;

export function createWebglScrolling(): Scrolling {
    return new Scrolling();
}
