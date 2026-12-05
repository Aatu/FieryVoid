/**
 * The TS ParticleEmitter has one uniform legacy lacks: pixelRatio (tests/client/fixes.particlePixelRatio.test.ts).
 * Comparison tests drop it from the TS side before comparing with legacy. Returns how many it dropped,
 * so a test can check the uniform was really there.
 */
export function dropParticlePixelRatio(tree: unknown): number {
    const seen = new Set<unknown>();
    let dropped = 0;
    const walk = (node: unknown) => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        const o = node as Record<string, unknown>;
        if ('gameTime' in o && 'zoomLevel' in o && 'pixelRatio' in o) {
            delete o.pixelRatio;
            dropped++;
        }
        for (const value of Object.values(o)) walk(value);
    };
    walk(tree);
    return dropped;
}

/**
 * The TS ParticleEmitter marks its mesh to be drawn with the 3D ship models (userData.raiseIn3D,
 * renderer/drawOrder.ts); legacy has no 3D view. Dropped from the TS side before comparing; returns how many.
 */
export function dropParticleRaiseIn3D(tree: unknown): number {
    const seen = new Set<unknown>();
    let dropped = 0;
    const walk = (node: unknown) => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        const o = node as Record<string, unknown>;
        if (o.raiseIn3D === true) {
            delete o.raiseIn3D;
            dropped++;
        }
        for (const value of Object.values(o)) walk(value);
    };
    walk(tree);
    return dropped;
}
