// 3D sky: removeStars (removeStars.ts) off the page's thread - half a second on a big map picture.
import { removeStars } from './removeStars';

self.onmessage = (event: MessageEvent<{ pixels: Uint8ClampedArray; width: number; height: number; radius: number }>) => {
    const { pixels, width, height, radius } = event.data;
    const result = removeStars(pixels, width, height, radius);
    (self as unknown as Worker).postMessage(result, [result.buffer]);
};
