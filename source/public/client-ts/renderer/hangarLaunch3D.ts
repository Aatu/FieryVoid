// The replay's hangar launch: a flight launched from a carrier (Hangar Ops) comes out of it.
//
// A launch resolves at the end of its turn, so the replay of that turn keeps the flight hidden
// (shipManager.shouldBeHidden) until its launch (HangarLaunch below) shows it:
// - step by step: after all the weapon fire, carrier by carrier (ReplayAnimationStrategy.animateHangarLaunches);
// - cinematic: during the movement, the flight riding along with its carrier until the movement ends.
//
// In the 3D view, when the carrier has a model with its hangar's position set (img/3d/ships.json
// "systems") and the flight's class has a model too, each fighter, one after another, starts at the
// hangar and flies out along a smooth curve: LAUNCH_RUN straight on in the direction it was launched
// (the flight's facing), then curving up or down into its own place in the flight. Otherwise (2D, no
// models, no hangar position) the flight just appears at its launch time.
//
// The fighters' models are moved by ShipModels3D.placements: each frame, given where the model would
// be drawn, where to draw it instead.
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { ModelOwner, ShipModels3D } from './shipModels3D';
import type { Point } from '../types/geometry';

/** How long one fighter's flight out takes (ms). */
export const LAUNCH_FLIGHT_MS = 1400;
/** The next fighter starts this long after the one before (ms). */
export const LAUNCH_GAP_MS = 140;
/** How far a fighter first goes straight out of the hangar (game units; a hex is 86.6 across). */
export const LAUNCH_RUN = 43;
/** Share of the flight over which a fighter grows from nothing to full size, coming out of the hull. */
export const LAUNCH_GROW = 0.15;
/** From this share of the flight on, a fighter turns from along its path to its place's facing. */
export const LAUNCH_SETTLE = 0.75;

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

/** The board's world frame (systemPoint's space: world coordinates). */
const WORLD = new Object3D();
const UP = new Vector3(0, 0, 1);

/**
 * Where a fighter is drawn `u` (0..1) of the way out: from the hangar point, LAUNCH_RUN along its
 * heading, then on to its place, `normal` (its world matrix there). A cubic curve, eased out (fast
 * out of the hangar, slowing into place); nose along the path, turning to its place's facing at the end.
 */
export function launchMatrix(hangar: Vector3, normal: Matrix4, u: number): Matrix4 {
    const end = new Vector3(), endTurn = new Quaternion(), endScale = new Vector3();
    normal.decompose(end, endTurn, endScale);
    const heading = new Vector3(1, 0, 0).applyQuaternion(endTurn).setZ(0);
    if (heading.lengthSq() < 1e-9) heading.set(1, 0, 0);
    heading.normalize();
    const p0 = hangar;
    const p1 = hangar.clone().addScaledVector(heading, LAUNCH_RUN);
    const p2 = end.clone().addScaledVector(heading, -LAUNCH_RUN * 0.6);
    const p3 = end;
    const t = 1 - (1 - u) ** 3;
    const s = 1 - t;
    const point = new Vector3()
        .addScaledVector(p0, s * s * s).addScaledVector(p1, 3 * s * s * t)
        .addScaledVector(p2, 3 * s * t * t).addScaledVector(p3, t * t * t);
    const tangent = new Vector3()
        .addScaledVector(p1.clone().sub(p0), 3 * s * s)
        .addScaledVector(p2.clone().sub(p1), 6 * s * t)
        .addScaledVector(p3.clone().sub(p2), 3 * t * t);
    if (tangent.lengthSq() < 1e-9) tangent.copy(heading);
    const forward = tangent.normalize();
    const side = new Vector3().crossVectors(UP, forward);
    if (side.lengthSq() < 1e-9) side.set(0, 1, 0);
    side.normalize();
    const up = new Vector3().crossVectors(forward, side);
    const along = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, side, up));
    const turn = along.slerp(endTurn, smoothstep(LAUNCH_SETTLE, 1, u));
    const grow = Math.max(0.001, smoothstep(0, LAUNCH_GROW, u));
    return new Matrix4().compose(point, turn, endScale.multiplyScalar(grow));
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

    constructor(readonly time: number, private readonly plan: LaunchPlan, private readonly followUntil: number | null = null) {
        this.fighters = plan.flightIcon.fighterSprites.filter(Boolean).length;
    }

    getDuration(): number {
        return this.plan.animated ? this.flyMs() : 0;
    }

    /** How long the fighters take to fly out, the last starting LAUNCH_GAP_MS after the one before it. */
    private flyMs(): number {
        return this.fighters > 0 ? LAUNCH_FLIGHT_MS + (this.fighters - 1) * LAUNCH_GAP_MS : 0;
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
        const scene = pageModels();
        const models = scene?.shipModels;
        if (!models || scene.view3D !== true || elapsed >= this.flyMs() || !this.plan.canFly()) {
            this.clear();
            return;
        }
        let order = 0;
        for (const sprite of flightIcon.fighterSprites) {
            if (!sprite) continue;
            const u = clamp01((elapsed - order++ * LAUNCH_GAP_MS) / LAUNCH_FLIGHT_MS);
            models.placements.set(sprite, (normal) => {
                if (u >= 1) return null;
                const hangar = models.systemPoint(carrierIcon, this.plan.hangarId, WORLD);
                return hangar ? launchMatrix(hangar, normal, u) : null;
            });
        }
    }

    /** The fighters back to their own places. */
    private clear(): void {
        const models = pageModels()?.shipModels;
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
