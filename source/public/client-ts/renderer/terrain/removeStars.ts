// 3D sky: the map pictures have stars painted in. Enlarged on the sky dome (SkyDome.ts) they turn into
// soft blobs, so they are taken out once, when the picture loads, and the sky's own sharp stars stand
// in for them.
//
// Morphological opening, per colour channel: each pixel takes the darkest value within `radius`
// (erosion: anything brighter than its surroundings and smaller than the square goes), then the
// brightest of those within `radius` (dilation: what is left grows back to its size). Large shapes
// (nebulae, planets) keep their shape and brightness; stars smaller than (2 * radius + 1) pixels
// across vanish. Both passes are separable (rows, then columns), and each is van Herk / Gil-Werman:
// a few comparisons a pixel whatever the radius.

/**
 * Each pixel's min (or max) over a run of 2 * radius + 1 along one axis, the line's ends repeated past
 * the edges. van Herk / Gil-Werman: the padded line is cut into blocks of the run's length; a running
 * min forward and one backward inside each block give any run's min from two values, so the cost does
 * not grow with the radius.
 */
function pass(from: Uint8ClampedArray, to: Uint8ClampedArray, width: number, height: number, radius: number, horizontal: boolean, max: boolean): void {
    const lines = horizontal ? height : width;
    const length = horizontal ? width : height;
    const step = horizontal ? 4 : width * 4;
    const k = 2 * radius + 1;
    const padded = Math.ceil((length + 2 * radius) / k) * k;
    const line = new Uint8Array(padded);
    const forward = new Uint8Array(padded);
    const backward = new Uint8Array(padded);
    const pick = max ? (a: number, b: number) => (a > b ? a : b) : (a: number, b: number) => (a < b ? a : b);
    for (let l = 0; l < lines; l++) {
        const start = horizontal ? l * width * 4 : l * 4;
        for (let channel = 0; channel < 3; channel++) {
            for (let i = 0; i < padded; i++) {
                const at = Math.min(length - 1, Math.max(0, i - radius));
                line[i] = from[start + at * step + channel]!;
            }
            for (let i = 0; i < padded; i++) forward[i] = i % k === 0 ? line[i]! : pick(forward[i - 1]!, line[i]!);
            for (let i = padded - 1; i >= 0; i--) backward[i] = (i + 1) % k === 0 ? line[i]! : pick(backward[i + 1]!, line[i]!);
            // pixel i's run is padded i .. i + 2 * radius
            for (let i = 0; i < length; i++) to[start + i * step + channel] = pick(backward[i]!, forward[i + 2 * radius]!);
        }
        for (let i = 0; i < length; i++) to[start + i * step + 3] = from[start + i * step + 3]!;
    }
}

/** RGBA pixels with stars up to 2 * radius + 1 pixels across taken out (a new array). */
export function removeStars(pixels: Uint8ClampedArray, width: number, height: number, radius: number): Uint8ClampedArray {
    const a = new Uint8ClampedArray(pixels.length);
    const b = new Uint8ClampedArray(pixels.length);
    pass(pixels, a, width, height, radius, true, false);
    pass(a, b, width, height, radius, false, false);
    pass(b, a, width, height, radius, true, true);
    pass(a, b, width, height, radius, false, true);
    return b;
}

/** Star radius in pixels for a picture: scaled with its size (painted stars are bigger on bigger pictures). */
export function starRadiusFor(width: number, height: number): number {
    return Math.max(2, Math.round(Math.min(width, height) / 240));
}
