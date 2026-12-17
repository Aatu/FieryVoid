// Port of client/renderer/animationStrategy/AnimationStrategy.js (published as
// window.AnimationStrategy, plus window.replayPlaybackRate and window.applyReplayPlaybackRate).
// The base of the strategies that drive the board's animations: a clock (total time, delta,
// direction, speed) and a list of animations it renders every frame.
//
// A class: its subclasses (IdleAnimationStrategy, ReplayAnimationStrategy) are ported too, and no
// remaining legacy file calls it as a function.
import { legacyPrototype } from '../../legacyCompat';
import type { Ship } from '../../model/ship';
import type { ShipIconContainer } from '../icon/ShipIconContainer';
import type { ShipIcon } from '../icon/ShipIcon';
import type { GameData } from '../../types/gamedata';



// Clamp to the range HTMLMediaElement.playbackRate accepts across browsers
// (values outside ~[0.0625, 16] throw or are ignored). Our replay speeds
// (0.25–8) are well inside this, but clamp defensively.
export function applyReplayPlaybackRate(audio: HTMLAudioElement | null | undefined): void {
    if (!audio) {
        return;
    }
    let rate = window.replayPlaybackRate || 1;
    if (rate < 0.0625) rate = 0.0625;
    if (rate > 16) rate = 16;
    try {
        audio.playbackRate = rate;
    } catch {
        // Some browsers throw for out-of-range/unsupported rates; ignore and
        // let the clip play at its natural speed.
    }
}
// The legacy global is an anonymous function expression (`window.applyReplayPlaybackRate =
// function (audio) {...}`), so its name is ''. Cleared after the declaration so the bundler's
// keep-names wrapper can't put one back.
Object.defineProperty(applyReplayPlaybackRate, 'name', { value: '' });

/** What a strategy holds and drives: Animations, the particle emitter container, and ad hoc
 *  {update, cleanUp, getDuration, render} records (ReplayAnimationStrategy.animateSectionLoss). */
export interface StrategyAnimation {
    update(gameData?: unknown): void;
    render(now?: number, total?: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void;
    cleanUp(...args: unknown[]): void;
    getDuration?(): number;
    getSectionLosses?(): { shipId: unknown; location: unknown; time: number }[]; // AllWeaponFireAgainstShipAnimation
}

export class AnimationStrategy {
    declare shipIconContainer: ShipIconContainer;
    declare turn: number;
    declare lastAnimationTime: number;
    declare totalAnimationTime: number;
    declare currentDeltaTime: number;
    declare animations: StrategyAnimation[];
    declare paused: boolean;
    declare goingBack: boolean;
    declare speedMultiplier: number;

    constructor(shipIcons?: ShipIconContainer, turn?: number) {
        this.shipIconContainer = null as unknown as ShipIconContainer; // TYPE-ODDITY: null for a moment: the constructor sets it a few lines on
        this.turn = 0;
        this.lastAnimationTime = 0;
        this.totalAnimationTime = 0;
        this.currentDeltaTime = 0;
        this.animations = [];
        this.paused = true;
        this.shipIconContainer = shipIcons as ShipIconContainer; // TYPE-ODDITY: undefined from ReplayAnimationStrategy's super(), which sets both after
        this.turn = turn as number;
        this.goingBack = false;
        // Replay fast-forward / rewind: scales how fast totalAnimationTime
        // advances each frame. 1 = normal speed. Applied to the already
        // sanitised currentDeltaTime (see updateTotalAnimationTime), so the
        // >1000ms audio-spam guard in updateDeltaTime is preserved.
        this.speedMultiplier = 1;
    }

    activate(): this {
        this.play();

        return this;
    }

    update(gameData: GameData): this {

        this.animations.forEach(function (animation) {
            animation.update(gameData);
        });

        return this;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    stop(gameData?: GameData): void {

        this.lastAnimationTime = 0;
        this.totalAnimationTime = 0;
        this.currentDeltaTime = 0;
        this.pause();
    }

    back(): void {
        this.goingBack = true;
        this.paused = false;
        this.speedMultiplier = 1;
        this.lastAnimationTime = 0; // Re-baseline after an idle gap (see play()).
    }

    play(): void {
        this.paused = false;
        this.goingBack = false;
        this.speedMultiplier = 1;
        // Idle render-loop gating: the loop stops calling render() while the board
        // is static, so lastAnimationTime can be stale by an arbitrary gap when an
        // animation (re)starts. Clear it so updateDeltaTime re-baselines on the
        // first frame (delta 0) instead of fast-forwarding totalAnimationTime by
        // the whole idle gap — which skipped projectile travel straight to impact.
        this.lastAnimationTime = 0;
    }

    pause(): void {
        this.paused = true;
        this.goingBack = false;
        this.speedMultiplier = 1;
    }

    // Replay fast-forward / rewind. forward=false rewinds. multiplier is the
    // playback rate (e.g. 2/4/8). multiplier 1 with forward true is identical
    // to play(); with forward false identical to back().
    fastSeek(multiplier: number, forward: boolean): void {
        this.paused = false;
        this.goingBack = !forward;
        this.speedMultiplier = multiplier;
        this.lastAnimationTime = 0; // Re-baseline after an idle gap (see play()).
    }

    isPaused(): boolean {
        return this.paused;
    }

    // Idle render-loop gating: true while frames need to keep advancing.
    // Active (non-paused) playback with at least one animation means the board
    // is moving; a paused strategy or an empty animation list is static.
    isAnimating(): boolean {
        return !this.paused && this.animations.length > 0;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    deactivate(scene?: unknown): this {
        return this;
    }

    goToTime(time: number): this {
        this.totalAnimationTime = time;
        return this;
    }

    render(_coordinateConverter: unknown, _scene: unknown, zoom: number): void {
        updateDeltaTime.call(this, this.paused);
        updateTotalAnimationTime.call(this, this.paused);
        // Publish the rate sounds should play at this frame. Effects only fire
        // their clips while playing forward (not paused/back), so the rate is
        // simply the current speedMultiplier.
        window.replayPlaybackRate = this.speedMultiplier;
        this.animations.forEach(function (this: AnimationStrategy, animation) {
            animation.render(new Date().getTime(), this.totalAnimationTime, this.lastAnimationTime, this.currentDeltaTime, zoom, this.goingBack, this.paused);
        }, this);
    }

    positionAndFaceAllIcons(): void {
        this.shipIconContainer.positionAndFaceAllIcons();
    }

    positionAndFaceIcon(icon: ShipIcon): void {
        icon.positionAndFaceIcon();
    }

    // ⚠️ The filter compares each animation with ITSELF, so it removes every animation, not just
    // `toRemove` (see TYPESCRIPT_CLIENT_REFACTOR.md). Ported as it behaves.
    removeAnimation(toRemove: StrategyAnimation & { deactivate(): void }): void {
        this.animations = this.animations.filter(function (animation) {
            return animation !== toRemove; // ts-client-fixes: legacy compared animation with itself (removed every animation)
        });

        toRemove.deactivate();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    shipMovementChanged(ship: Ship): void { }
}

legacyPrototype(AnimationStrategy, [
    'activate', 'update', 'stop', 'back', 'play', 'pause', 'fastSeek', 'isPaused', 'isAnimating', 'deactivate',
    'goToTime', 'render', 'positionAndFaceAllIcons', 'positionAndFaceIcon', 'removeAnimation', 'shipMovementChanged'
]);

function updateTotalAnimationTime(this: AnimationStrategy, paused: boolean): void {
    if (paused) {
        return;
    }

    const step = this.currentDeltaTime * this.speedMultiplier;

    if (this.goingBack) {
        this.totalAnimationTime -= step;
    } else {
        this.totalAnimationTime += step;
    }
}

function updateDeltaTime(this: AnimationStrategy, paused: boolean): void {
    const now = Date.now();

    if (!this.lastAnimationTime) {
        this.lastAnimationTime = now;
        this.currentDeltaTime = 0;
        return;
    }

    const delta = now - this.lastAnimationTime;
    this.lastAnimationTime = now;

    // If paused, hidden, or a massive time jump occurred (e.g. tab sleep), zero the delta
    // to prevent animations "catching up" all at once (and blasting overlapping audio).
    if (paused || document.hidden || delta > 1000) {
        this.currentDeltaTime = 0;
    } else {
        this.currentDeltaTime = delta;
    }
}
