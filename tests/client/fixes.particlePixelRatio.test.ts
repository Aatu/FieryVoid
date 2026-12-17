/**
 * ts-client-fixes / 3d-renderer: effect particles are WebGL points, and gl_PointSize counts device
 * pixels while the board counts CSS pixels. The shared effect shader (shaders.php) left the pixel
 * ratio out, so on a Retina screen every effect particle was half size while the distances between
 * particles stayed full size - a bolt's white core sat past the tip of its glow. The TS client patches
 * the point size with a pixelRatio uniform; zoomLevel keeps its meaning (1 / zoom), since the shader
 * also turns particles white below zoomLevel 0.2. Legacy keeps the shader unchanged.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { withPixelRatio } from '../../source/public/client-ts/renderer/animationStrategy/animation/ParticleEmitter';

/** The effect vertex shader exactly as game.php serves it. */
function effectVertexShader(): string {
    const php = readFileSync(path.resolve(import.meta.dirname, '../../source/public/shaders.php'), 'utf8');
    const match = php.match(/<script id="effectVertexShader"[^>]*>([\s\S]*?)<\/script>/);
    if (!match) throw new Error('effectVertexShader not found in shaders.php');
    return match[1]!;
}

describe('effect particle point size and the pixel ratio', () => {
    it('multiplies the point size by pixelRatio in the real shader, and changes nothing else', () => {
        const original = effectVertexShader();
        const patched = withPixelRatio(original);
        expect(patched.startsWith('uniform float pixelRatio;\n')).toBe(true);
        const sizeLines = patched.split('\n').filter((line) => line.includes('gl_PointSize') && line.includes('zoomLevel'));
        expect(sizeLines).toHaveLength(1);
        expect(sizeLines[0]!.trim()).toBe('gl_PointSize = clamp(size + (sizeChange * elapsedTime), 0.0, 1024.0) * zoomLevel * pixelRatio;');
        // the white-when-zoomed-out switch still reads zoomLevel alone
        expect(patched).toContain('if (zoomLevel < 0.2) {');
        // everything else is untouched
        expect(patched.replace('uniform float pixelRatio;\n', '').replace(' * pixelRatio;', ';')).toBe(original);
    });

    it('leaves a shader it does not recognise alone', () => {
        const other = 'void main() { gl_PointSize = 4.0; }';
        expect(withPixelRatio(other)).toBe(other);
    });
});
