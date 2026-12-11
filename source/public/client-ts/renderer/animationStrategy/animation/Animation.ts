// Port of client/renderer/animationStrategy/animation/Animation.js (published as
// window.Animation, replacing the browser's own Web Animations `Animation`, as the legacy file did).
//
// ⚠️ A CONSTRUCTOR FUNCTION, NOT A CLASS, ON PURPOSE. Thirteen legacy files subclass it the old way
// and call `Animation.call(this)` from their constructors; an ES class throws when called without
// `new`. Make it a class only once every caller is ported (ported.test.ts enforces this).
import { legacyPrototype } from '../../../legacyCompat';
import type { Point } from '../../../types/geometry';

export interface Animation {
    active: boolean;
    start(): void;
    stop(): void;
    reset(): void;
    cleanUp(...args: unknown[]): void;
    update(gameData?: unknown): void;
    // Replay animations are rendered with (now, total, last, delta, zoom, back, paused).
    render(now?: number, total?: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void;
}

/** A replay's per-ship movement animation, as the fire and destruction animations read it
 *  (ShipMovementAnimation, or ReplayAnimationStrategy's SyncedIconAnimation for an attached pod). */
export interface PositionedAnimation {
    getPositionAndFacingAtTime(time: number): { position: Point; facing: number; heading: number };
}

/** ReplayAnimationStrategy.movementAnimations: ship id -> that ship's movement animation (absent for a skipped unit). */
export type MovementAnimations = Record<string, PositionedAnimation>;

/** One piece a composite replay animation holds and drives: an effect, a camera pan, or an ad hoc
 *  {render, getDuration, cleanUp} record (AllWeaponFireAgainstShipAnimation.buildAnimation). */
export interface ReplayPiece {
    render(now?: number, total?: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void;
    getDuration(): number;
    cleanUp(): void;
}

export interface AnimationConstructor {
    new (): Animation;
    (this: Animation): void;
    prototype: Animation;
}

export const Animation = function Animation(this: Animation) {
    this.active = false;
} as unknown as AnimationConstructor;

Animation.prototype.start = function (this: Animation): void {
    this.active = true;
};

Animation.prototype.stop = function (this: Animation): void {
    this.active = false;
};

Animation.prototype.reset = function (): void {};

Animation.prototype.cleanUp = function (): void {};

Animation.prototype.update = function (): void {};

Animation.prototype.render = function (): void {};

legacyPrototype(Animation, ['start', 'stop', 'reset', 'cleanUp', 'update', 'render']);
