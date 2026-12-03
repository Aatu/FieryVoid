/**
 * Legacy vs TS: hide/show/setPosition on webglSprite, LineSprite, TextSprite and BallisticLineSprite,
 * which share their bodies through renderer/sprite/meshSprite.ts. Pins each class's wiring
 * (visibility after each call, position incl. z, and that every call returns the sprite).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { installCanvasRecorder } from './support/recordingContext';

const FILES = ['client/lib/HexagonMath.js', 'client/lib/AbstractCanvas.js', 'client/mathlib.js', 'client/model/hexagon/Cube.js', 'client/model/hexagon/Offset.js', 'client/renderer/sprite/webglSprite.js',
    'client/renderer/sprite/LineSprite.js', 'client/renderer/sprite/TextSprite.js', 'client/renderer/sprite/BallisticLineSprite.js'];
const SHADERS = '<script id="spriteVertexShader">v</script><script id="spriteFragmentShader">f</script>';

function scenario(C: LegacyWorld) {
    const sprites: Record<string, { mesh: { visible: boolean; position: { x: number; y: number; z: number } } } & Record<string, (...a: unknown[]) => unknown>> = {
        webgl: new C.webglSprite(null, { width: 10, height: 10 }, 4),
        line: new C.LineSprite({ x: 0, y: 0 }, { x: 3, y: 4 }, 2, 7),
        lineNoZ: new C.LineSprite({ x: 0, y: 0 }, { x: 3, y: 4 }, 2),
        text: new C.TextSprite('Hi', '#fff', 5),
        textNoZ: new C.TextSprite('Hi'),
        arrows: new C.BallisticLineSprite({ x: 0, y: 0 }, { x: 10, y: 0 }, 1, 6),
        arrowsNoZ: new C.BallisticLineSprite({ x: 0, y: 0 }, { x: 10, y: 0 }, 1)
    };
    const out: Record<string, unknown[]> = {};
    for (const [name, s] of Object.entries(sprites)) {
        const steps: unknown[] = [];
        const snap = (r: unknown) => steps.push([r === s, s.mesh.visible, { ...s.mesh.position }]);
        snap(s.hide!());
        snap(s.show!());
        snap(s.hide!());
        snap(s.setPosition!({ x: -3, y: 8.5 }));
        snap(s.show!());
        snap(s.setPosition!({ x: 0, y: -1 }));
        out[name] = steps;
    }
    return out;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('mesh sprite methods', () => {
    it('hide/show/setPosition behave like the legacy ones on each sprite class', () => {
        document.body.innerHTML = SHADERS;
        installCanvasRecorder([]);
        const legacyFake = createFakeRenderer();
        const legacy = createLegacyWorld(FILES, { THREE: legacyFake.THREE, document, $: window.$, Config: { HEX_SIZE: 50 } });
        const legacyResult = scenario(legacy);

        document.body.innerHTML = SHADERS;
        installCanvasRecorder([]);
        const tsFake = createFakeRenderer();
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.Config = { HEX_SIZE: 50 };
        const target = {} as LegacyWorld;
        loadPortedFiles(FILES, target as unknown as Window);
        const tsResult = scenario(target);

        // Guard: the scenario really toggled visibility and moved z.
        expect(legacyResult.line![0]).toEqual([true, false, expect.objectContaining({ z: expect.any(Number) })]);
        expect((legacyResult.text![3] as unknown[])[2]).toMatchObject({ x: -3, y: 8.5, z: 5 });
        expect(tsResult).toEqual(legacyResult);
    });
});
