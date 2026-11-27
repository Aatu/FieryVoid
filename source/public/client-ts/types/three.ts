/**
 * THREE objects as ported code handles them. Loosely typed until the renderer gets real
 * types (TYPESCRIPT_CLIENT_PLAN.md Phase 4, with the `three` upgrade); THREE itself is read from
 * window.THREE, the shim the page loads.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ThreeObject = any;

/** A sprite's width and height in game units. */
export interface SpriteSize {
    width: number;
    height: number;
}
