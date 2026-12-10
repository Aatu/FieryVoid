// The replay's hangar launch: a flight launched from a carrier (Hangar Ops) comes out of it.
//
// A launch resolves at the end of its turn, so the replay of that turn keeps the flight hidden
// (shipManager.shouldBeHidden) until its launch (HangarLaunch below) shows it:
// - step by step: after all the weapon fire, carrier by carrier (ReplayAnimationStrategy.animateHangarLaunches);
// - cinematic: during the movement, the flight riding along with its carrier until the movement ends.
//
// In the 3D view, when the carrier has a model with its hangar's position set (img/3d/ships.json
// "systems") and the flight's class has a model too, each fighter, one after another, starts at the
// hangar and flies out along a smooth curve: `run` straight on in the direction it was launched (the
// flight's facing), then curving up or down into its own place in the flight. Otherwise (2D, no
// models, no hangar position) the flight just appears at its launch time. The path's settings are the
// carrier class's (img/3d/ships.json "launch", over the defaults: shipModelCatalog.ts LaunchSettings),
// tried out in the ship editor (editor/launchPanel.ts), which plays the same HangarLaunch.
//
// The fighters' models are moved by ShipModels3D.placements: each frame, given where the model would
// be drawn, where to draw it instead.
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { ModelOwner, ShipModels3D } from './shipModels3D';
import type { Point } from '../types/geometry';
import { DEFAULT_LAUNCH, type LaunchSettings } from './shipModelCatalog';

/** What this reads of a ship's icon (ShipIcon). */
export interface LaunchIcon {
    hide(): void;
    show(): void;
    setPosition(position: Point): void;
    getPosition(): Point;
    setFacing(facing: number): void;
    getFacing(): number;
}
/** ... and of the flight's (FlightIcon): one sprite per fighter. */
export interface LaunchFlightIcon extends LaunchIcon { fighterSprites: readonly ({ mesh: object } | undefined)[] }

export interface LaunchPlan {
    flightIcon: LaunchFlightIcon;
    carrierIcon: LaunchIcon & ModelOwner;
    hangarId: number;
    /** Where the flight ends up (its launch hex) and its facing there (degrees, as ShipIcon.setFacing). */
    at: Point;
    facing: number;
    /** The carrier's facing at the end of its move (same units): the flight keeps its facing off it while it rides along. */
    carrierFacing: number;
    /** The carrier's launch settings (read as it plays: the ship editor changes them). */
    settings: () => LaunchSettings;
    /**
     * Whether the fighters fly out (3D models and a hangar position), or the flight just appears: asked as it
     * plays (the model list may not be in yet when the replay is built). animated: the same when the replay
     * was built, which gives the step-by-step replay its time for the launch.
     */
    canFly: () => boolean;
    animated: boolean;
}

const pageModels = () => (window as unknown as { webglScene?: { view3D?: boolean; shipModels?: ShipModels3D } }).webglScene;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (from: number, to: number, x: number) => {
    const t = clamp01((x - from) / (to - from));
    return t * t * (3 - 2 * t);
};

/** smoothstep's gentler kin: no jolt at either end (its rate of change eases in and out too). */
const smootherstep = (from: number, to: number, x: number) => {
    const t = clamp01((x - from) / (to - from));
    return t * t * t * (t * (t * 6 - 15) + 10);
};

/** A fighter is full size by this share of its flight (from startSize at the hangar). */
export const GROW_UNTIL = 0.5;

/** The board's world frame (systemPoint's space: world coordinates). */
const WORLD = new Object3D();
const UP = new Vector3(0, 0, 1);

/**
 * Where a fighter is drawn `u` (0..1) of the way out: from the hangar point, `run` along its heading,
 * level with the hangar, then curving on to its place, `normal` (its world matrix there), lined up with
 * it `approach` before it, raised (or lowered) by `lift` only once the run is done. A cubic curve, eased out (fast out of the hangar, slowing into place); nose
 * along the path, turning to its place's facing from `settle` on; `startSize` of its size at the hangar, growing to
 * full size by GROW_UNTIL of its flight time.
 */
export function launchMatrix(hangar: Vector3, normal: Matrix4, u: number, settings: LaunchSettings = DEFAULT_LAUNCH, dock = false, headingTurn = 0): Matrix4 {
    const end = new Vector3(), endTurn = new Quaternion(), endScale = new Vector3();
    normal.decompose(end, endTurn, endScale);
    // the path's direction: the fighter's facing at its place, turned by headingTurn (radians, round the board's up: a
    // docking flight's path follows the hangar's launch direction, whatever way the flight faces)
    const heading = new Vector3(1, 0, 0).applyQuaternion(endTurn).setZ(0).applyAxisAngle(UP, headingTurn);
    if (heading.lengthSq() < 1e-9) heading.set(1, 0, 0);
    heading.normalize();
    // two pieces: the straight run, level with the hangar, then a curve on to the place. It leaves the run
    // level (no kink) and only then rises or drops: the lift is on its second control point (twice over, so
    // the curve's middle is about `lift` up, as when both were raised)
    const p0 = hangar.clone().addScaledVector(heading, settings.run);
    // how wide the curve swings out from the run: its first handle, `curve` of the way from the run's end to the place
    const p1 = p0.clone().addScaledVector(heading, Math.max(settings.approach, p0.distanceTo(end) * settings.curve));
    const p2 = end.clone().addScaledVector(heading, -settings.approach).addScaledVector(UP, settings.lift * 2);
    const p3 = end;
    // the curve's length, roughly (between its chord and its control polygon): the run's share of the way
    const curve = (p0.distanceTo(p1) + p1.distanceTo(p2) + p2.distanceTo(p3) + p0.distanceTo(p3)) / 2;
    const split = settings.run > 0 ? settings.run / (settings.run + curve) : 0;
    /** The path's point and nose-along-the-path orientation `v` (0..1) of the flight's time in. */
    const at = (v: number) => {
        const eased = 1 - (1 - v) ** settings.ease;
        let point: Vector3, tangent: Vector3;
        if (eased < split) {
            point = hangar.clone().addScaledVector(heading, settings.run * eased / split);
            tangent = heading.clone();
        } else {
            const t = split >= 1 ? 1 : (eased - split) / (1 - split);
            const s = 1 - t;
            point = new Vector3()
                .addScaledVector(p0, s * s * s).addScaledVector(p1, 3 * s * s * t)
                .addScaledVector(p2, 3 * s * t * t).addScaledVector(p3, t * t * t);
            tangent = new Vector3()
                .addScaledVector(p1.clone().sub(p0), 3 * s * s)
                .addScaledVector(p2.clone().sub(p1), 6 * s * t)
                .addScaledVector(p3.clone().sub(p2), 3 * t * t);
        }
        if (tangent.lengthSq() < 1e-9) tangent.copy(heading);
        const forward = tangent.normalize();
        const side = new Vector3().crossVectors(UP, forward);
        if (side.lengthSq() < 1e-9) side.set(0, 1, 0);
        side.normalize();
        const up = new Vector3().crossVectors(forward, side);
        return { point, along: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, side, up)) };
    };
    const { point, along } = at(u);
    // in space the nose need not follow the path: from `settle` on it turns, gently, from where it pointed
    // then (fixed: turning from the ever-changing path direction flipped it round mid-turn) to its place's facing
    let turn = along;
    if (dock) {
        // docking (the launch backwards, u going 1 -> 0): nose along the way it moves (the path's direction turned
        // round its up), after a turn at the start: from its place's facing, eased in and out, to the way it is moving
        // by the time it is (1 - settle) of the way - the launch's settling turn, at the other end and the other way
        const backwards = (q: Quaternion) => q.clone().multiply(new Quaternion(0, 0, 1, 0));
        const p = 1 - u, turnUntil = 1 - settings.settle;
        turn = backwards(along);
        if (turnUntil > 0 && p < turnUntil) {
            const to = backwards(at(settings.settle).along);
            if (to.dot(endTurn) < 0) to.set(-to.x, -to.y, -to.z, -to.w); // the short way round
            turn = endTurn.clone().slerp(to, smootherstep(0, turnUntil, p));
        }
    } else if (settings.settle < 1 && u > settings.settle) {
        const from = at(settings.settle).along;
        if (from.dot(endTurn) < 0) from.set(-from.x, -from.y, -from.z, -from.w); // the short way round
        turn = from.slerp(endTurn, smootherstep(settings.settle, 1, u));
    }
    const size = settings.startSize + (1 - settings.startSize) * smoothstep(0, GROW_UNTIL, u);
    return new Matrix4().compose(point, turn, endScale.multiplyScalar(size));
}

/**
 * One flight's launch, from `time` (replay ms): before it the flight is hidden (still aboard), from
 * it shown, its fighters flying out of the hangar (see the top). followUntil (the cinematic replay):
 * until then the flight rides along with its carrier, which is still moving. An animation of
 * ReplayAnimationStrategy's list.
 */
export class HangarLaunch {
    active = false;
    private readonly fighters: number;

    /**
     * models: the models it moves (the ship editor's; default the page's, webglScene.shipModels, in 3D only).
     */
    constructor(readonly time: number, private readonly plan: LaunchPlan, private readonly followUntil: number | null = null,
        private readonly models: () => ShipModels3D | null = () => { const scene = pageModels(); return scene?.view3D === true ? scene.shipModels ?? null : null; }) {
        this.fighters = plan.flightIcon.fighterSprites.filter(Boolean).length;
    }

    getDuration(): number {
        return this.plan.animated ? this.flyMs() : 0;
    }

    /** How long the fighters take to fly out, each starting gapMs after the one before it. */
    flyMs(): number {
        const { flightMs, gapMs } = this.plan.settings();
        return this.fighters > 0 ? flightMs + (this.fighters - 1) * gapMs : 0;
    }

    render(_now?: number, total?: number): void {
        if (typeof total !== 'number') return;
        const { flightIcon, carrierIcon } = this.plan;
        const elapsed = total - this.time;
        if (elapsed < 0) {
            flightIcon.hide(); // still aboard
            this.clear();
            return;
        }
        flightIcon.show();
        if (this.followUntil !== null && total < this.followUntil) {
            flightIcon.setPosition(carrierIcon.getPosition());
            flightIcon.setFacing(carrierIcon.getFacing() + this.plan.facing - this.plan.carrierFacing);
        } else {
            flightIcon.setPosition(this.plan.at);
            flightIcon.setFacing(this.plan.facing);
        }
        const models = this.models();
        if (!models || elapsed >= this.flyMs() || !this.plan.canFly()) {
            this.clear();
            return;
        }
        const settings = this.plan.settings();
        let order = 0;
        for (const sprite of flightIcon.fighterSprites) {
            if (!sprite) continue;
            const u = clamp01((elapsed - order++ * settings.gapMs) / settings.flightMs);
            models.placements.set(sprite, (normal) => {
                if (u >= 1) return null;
                const hangar = models.systemPoint(carrierIcon, this.plan.hangarId, WORLD);
                return hangar ? launchMatrix(hangar, normal, u, settings) : null;
            });
        }
    }

    /** The fighters back to their own places. */
    private clear(): void {
        const models = this.models() ?? pageModels()?.shipModels;
        if (!models) return;
        for (const sprite of this.plan.flightIcon.fighterSprites) if (sprite) models.placements.delete(sprite);
    }

    cleanUp(): void {
        this.clear();
    }

    start(): void { this.active = true; }
    stop(): void { this.active = false; }
    reset(): void {}
    update(): void {}
}

/** A flight docking (HangarDock): the carrier's bay it goes into and the craft that go (their sprites, the flight's order). */
export interface DockPlan {
    flightIcon: LaunchIcon;
    carrierIcon: LaunchIcon & ModelOwner;
    hangarId: number;
    /** The docking craft's sprites (FlightIcon.fighterSprites): each is hidden once it is in. */
    sprites: readonly { hide(): void; show(): void }[];
    /** The whole flight docks: its icon is hidden once the last is in. */
    whole: boolean;
    /** The hangar's launch direction against the flight's facing (radians, as the icons' rotation): the path follows it. */
    headingTurn?: number;
    settings: () => LaunchSettings;
    canFly: () => boolean;
    animated: boolean;
}

/**
 * One flight docking into its carrier, from `time` (replay ms): the launch's path played backwards (HangarLaunch), each
 * fighter's nose along the way it moves (launchMatrix's dock) - each
 * docking fighter flies from its place along the launch's path back into the hangar, the last out the first in,
 * and is gone once in (all of them: the flight's icon hidden). Without models or a hangar position (2D) the craft
 * just go at `time`. Before `time` they are as they were. An animation of ReplayAnimationStrategy's list.
 */
export class HangarDock {
    active = false;
    /** Whether this hid the craft (shown again if the replay goes back before that). */
    private hid = false;

    constructor(readonly time: number, private readonly plan: DockPlan,
        private readonly models: () => ShipModels3D | null = () => { const scene = pageModels(); return scene?.view3D === true ? scene.shipModels ?? null : null; }) {}

    getDuration(): number {
        return this.plan.animated ? this.flyMs() : 0;
    }

    flyMs(): number {
        const { flightMs, gapMs } = this.plan.settings();
        const n = this.plan.sprites.length;
        return n > 0 ? flightMs + (n - 1) * gapMs : 0;
    }

    render(_now?: number, total?: number): void {
        if (typeof total !== 'number') return;
        const elapsed = total - this.time;
        if (elapsed < 0) {
            this.unhide(); // not yet: still out
            this.clear();
            return;
        }
        const models = this.models();
        const flyMs = this.flyMs();
        if (!models || elapsed >= flyMs || !this.plan.canFly()) {
            this.clear();
            this.hide(); // in
            return;
        }
        this.unhide();
        const settings = this.plan.settings();
        const { carrierIcon, hangarId } = this.plan;
        this.plan.sprites.forEach((sprite, i) => {
            // the launch backwards: where its launch would have it at the mirrored time
            const u = clamp01((flyMs - elapsed - i * settings.gapMs) / settings.flightMs);
            models.placements.set(sprite, (normal) => {
                if (u >= 1) return null;
                const hangar = models.systemPoint(carrierIcon, hangarId, WORLD);
                return hangar ? launchMatrix(hangar, normal, u, settings, true, this.plan.headingTurn ?? 0) : null;
            });
        });
    }

    private hide(): void {
        if (this.hid) return;
        this.hid = true;
        for (const sprite of this.plan.sprites) sprite.hide();
        if (this.plan.whole) this.plan.flightIcon.hide();
    }

    private unhide(): void {
        if (!this.hid) return;
        this.hid = false;
        for (const sprite of this.plan.sprites) sprite.show();
        if (this.plan.whole) this.plan.flightIcon.show();
    }

    private clear(): void {
        const models = this.models() ?? pageModels()?.shipModels;
        if (!models) return;
        for (const sprite of this.plan.sprites) models.placements.delete(sprite);
    }

    cleanUp(): void {
        this.clear();
        this.unhide();
    }

    start(): void { this.active = true; }
    stop(): void { this.active = false; }
    reset(): void {}
    update(): void {}
}
