/* smartBackground (UI/smartBackground.ts): a CSS-background image falls back to its .png/.jpg when its .webp is missing
   (2026-12-20: blank system icons on an instance without the .webp files). jsdom loads no images, so Image is stubbed and
   the test fires the probe's onerror itself. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { onSmartBackgroundFallback, originalFor, resetSmartBackground, smartBackground } from '../../source/public/client-ts/UI/smartBackground';

class FakeImage {
    static made: FakeImage[] = [];
    src = '';
    onerror: (() => void) | null = null;
    constructor() { FakeImage.made.push(this); }
}

const realImage = globalThis.Image;
let webp = true;

beforeEach(() => {
    resetSmartBackground();
    FakeImage.made = [];
    webp = true;
    (globalThis as unknown as { Image: unknown }).Image = FakeImage;
    (window as unknown as { AssetManager: unknown }).AssetManager = {
        //as assetManager.js: undefined back as it came; the first .png/.jpg swapped for .webp where supported, a version query either way
        getSmartImagePath: (path: string | undefined) => path === undefined ? path : (webp ? path.replace('.png', '.webp').replace('.jpg', '.webp') : path) + '?v=7'
    };
});

afterEach(() => {
    (globalThis as unknown as { Image: unknown }).Image = realImage;
});

describe('smartBackground', () => {
    it('answers the .webp and probes it once', () => {
        expect(smartBackground('./img/systemicons/laser.png')).toBe('./img/systemicons/laser.webp?v=7');
        expect(smartBackground('./img/systemicons/laser.png')).toBe('./img/systemicons/laser.webp?v=7');
        expect(FakeImage.made.map(i => i.src)).toEqual(['./img/systemicons/laser.webp?v=7']);
    });

    it('falls back to the .png, and tells subscribers, when the .webp fails to load', () => {
        let calls = 0;
        const stop = onSmartBackgroundFallback(() => { calls++; });
        smartBackground('./img/systemicons/laser.png');
        FakeImage.made[0]!.onerror!();
        expect(calls).toBe(1);
        expect(smartBackground('./img/systemicons/laser.png')).toBe('./img/systemicons/laser.png?v=7');
        expect(FakeImage.made).toHaveLength(1); //no second probe
        stop();
        smartBackground('./img/systemicons/other.png');
        FakeImage.made[1]!.onerror!();
        expect(calls).toBe(1); //unsubscribed
    });

    it('keeps the .webp when it loads, and other images are unaffected by a missing one', () => {
        smartBackground('./img/a.png');
        smartBackground('./img/b.png');
        FakeImage.made[0]!.onerror!();
        expect(smartBackground('./img/a.png')).toBe('./img/a.png?v=7');
        expect(smartBackground('./img/b.png')).toBe('./img/b.webp?v=7');
    });

    it('puts a .jpg back as .jpg', () => {
        smartBackground('./img/ships/big.jpg');
        FakeImage.made[0]!.onerror!();
        expect(smartBackground('./img/ships/big.jpg')).toBe('./img/ships/big.jpg?v=7');
        expect(originalFor('./img/x.JPEG', './img/x.webp?v=1')).toBe('./img/x.JPEG?v=1');
    });

    it('does not probe when the browser gets no .webp, and passes undefined through', () => {
        webp = false;
        expect(smartBackground('./img/systemicons/laser.png')).toBe('./img/systemicons/laser.png?v=7');
        expect(FakeImage.made).toHaveLength(0);
        expect(smartBackground(undefined)).toBeUndefined();
    });
});
