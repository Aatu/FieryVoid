/**
 * A stand-in for CanvasRenderingContext2D that records every method call and property write, in
 * order, so 2D drawing code can be compared on DATA rather than pixels. Reading a property that
 * was written returns the written value; reading anything else gives a recording function.
 *
 * Methods whose RESULT the code uses get deterministic answers, identical in both worlds:
 * - measureText: width from the font size and text length, plus bounding-box metrics. A text
 *   starting with "@w=<number>" measures exactly that wide, to test boundaries (e.g. `<` vs `<=`).
 * - getImageData: a fixed byte pattern in which pixel k has alpha k % 256, so every alpha value
 *   occurs once the image has 256 pixels.
 * - createImageData: a real, zeroed RGBA buffer the code can write into. The putImageData that
 *   follows is logged with it, and toPlain digests the pixels, so the drawn image is compared.
 */
import { vi } from 'vitest';

function fontPx(font: unknown): number {
    const match = /(\d+(?:\.\d+)?)px/.exec(String(font ?? ''));
    return match ? Number(match[1]) : 10;
}

export function createRecordingContext(log: unknown[], name = 'ctx'): CanvasRenderingContext2D {
    const state: Record<string, unknown> = {};
    const special: Record<string, (...args: unknown[]) => unknown> = {
        measureText: (text) => {
            const px = fontPx(state.font);
            const exact = /^@w=(\d+(?:\.\d+)?)/.exec(String(text));
            const width = exact ? Number(exact[1]) : String(text).length * px * 0.6;
            return { width, actualBoundingBoxAscent: px * 0.72, actualBoundingBoxDescent: px * 0.04 };
        },
        createRadialGradient: () => ({ addColorStop: (...stop: unknown[]) => log.push([name, 'gradient.addColorStop', stop]) }),
        createLinearGradient: () => ({ addColorStop: (...stop: unknown[]) => log.push([name, 'gradient.addColorStop', stop]) }),
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(Number(w) * Number(h) * 4), width: w, height: h }),
        getImageData: (_x, _y, w, h) => {
            const data = new Uint8ClampedArray(Number(w) * Number(h) * 4);
            for (let i = 0; i < data.length; i++) data[i] = i % 4 === 3 ? (i >> 2) % 256 : (i * 37) % 256;
            return { data, width: w, height: h };
        }
    };
    return new Proxy({}, {
        get(_target, key) {
            if (typeof key === 'symbol') return undefined;
            if (key in state) return state[key];
            return (...args: unknown[]) => {
                log.push([name, key, args]);
                return special[key]?.(...args);
            };
        },
        set(_target, key, value) {
            if (typeof key === 'symbol') return false;
            log.push([name, `${key}=`, value]);
            state[key] = value;
            return true;
        }
    }) as CanvasRenderingContext2D;
}

/**
 * Make every jsdom <canvas> (however it was created: jQuery, document.createElement...) hand out a
 * recording 2D context, one per element, named canvas#1, canvas#2... in the order first asked.
 * Call inside a test; vi.restoreAllMocks() undoes it.
 */
export function installCanvasRecorder(log: unknown[]): void {
    const contexts = new WeakMap<object, { name: string; ctx: CanvasRenderingContext2D }>();
    let count = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, ...args: unknown[]) {
        let entry = contexts.get(this);
        if (!entry) {
            const name = `canvas#${++count}`;
            entry = { name, ctx: createRecordingContext(log, name) };
            contexts.set(this, entry);
        }
        log.push(['getContext', entry.name, args, this.width, this.height]);
        return entry.ctx;
    } as never);
}
