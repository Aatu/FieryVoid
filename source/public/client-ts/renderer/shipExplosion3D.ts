// 3D view: a destroyed ship blows up on top of its model, not on the board under it. The 2D
// explosion (ShipExplosion: a big glow and gas in the middle, a few small blasts round it) is sized
// for the ship's picture and drawn on the board, which the hovering model hides. Here the blasts sit
// on the hull's upper side (where a look down from above meets it: ShipModels3D.hitPoint), and the
// model's length sets how many there are and how big (blastPlan).
//
// Each blast has a particle pool of its own (a ParticleEmitterContainer), placed at its point every
// frame: raised to it in 3D, back on the board (same x, y) if the view goes 2D meanwhile. The points
// are kept in the model's own frame, so the blasts go with a ship still moving (the simultaneous
// replay blows ships up mid-movement); with the model gone they stay where it was last.
import { Vector3, type Object3D } from 'three';
import type { ModelOwner, ShipModels3D } from './shipModels3D';
import type { ThreeObject } from '../types/three';

/** A point in the board's frame (x, y game units; z the board's own, pressed in 3D). */
export interface BlastPoint { x: number; y: number; z: number }

export interface Blast { at: 'centre' | number; size: number; type: string; delay: number }

/** The final blast comes this long after the explosion starts (as in 2D: the ship fades just after). */
export const FINAL_BLAST_DELAY = 2000;
/** The cinematic replay: the small blasts start within this long (ms) of the final one. */
export const TOGETHER_SPREAD = 300;
/** The small blasts spread over this share of the model's extent. */
export const BLAST_SPREAD = 0.85;
/** Blasts sit this far (world units) above the hull, so the hull does not cut them. */
export const BLAST_LIFT = 3;

/**
 * The blasts for a model `length` game units long: the final glow and gas in the middle, at least
 * the 2D sizes, growing with the ship (gas 0.9, glow 1.5 times its length); one small blast per 12 units of length (4..14), each up to
 * the 2D blasts' size or a twelfth of the ship, at random points and times before the final one.
 */
export function blastPlan(length: number, random: () => number = Math.random): Blast[] {
    const blasts: Blast[] = [
        { at: 'centre', size: Math.max(80, 0.9 * length), type: 'gas', delay: FINAL_BLAST_DELAY },
        { at: 'centre', size: Math.max(200, 1.5 * length), type: 'glow', delay: FINAL_BLAST_DELAY },
    ];
    const count = Math.min(14, Math.max(4, Math.round(length / 12)));
    const unit = Math.max(12, length / 12);
    for (let i = 0; i < count; i++) {
        blasts.push({
            at: i,
            size: (random() * 2 + 1) * unit,
            type: random() < 0.5 ? 'gas' : 'pillar',
            delay: random() * FINAL_BLAST_DELAY,
        });
    }
    return blasts;
}

interface ExplosionScene { view3D?: boolean; scene?: Object3D; shipModels?: Pick<ShipModels3D, 'centrePoint' | 'hitPoint' | 'modelPoint' | 'modelLength'> }
interface Container { render(...args: unknown[]): void; cleanUp(): void; setPosition(pos: { x: number; y: number; z?: number }): void }

const pageScene = () => (window as unknown as { webglScene?: ExplosionScene }).webglScene;

type Models = NonNullable<ExplosionScene['shipModels']>;

/**
 * The blasts' points in the model's own frame (null: the model's middle): first the top of the hull
 * over the model's middle, then `count` on its upper side (a look down from high above at random spots
 * in the model; one that meets no hull takes the middle's). Null if the ship shows no model.
 */
function topPoints(models: Models, icon: ModelOwner, scene: Object3D, count: number, random: () => number): (Vector3 | null)[] | null {
    const centre = models.centrePoint(icon, scene);
    if (!centre) return null;
    const zScale = scene.scale.z || 1;
    const above = new Vector3(centre.x, centre.y, centre.z + 1000 / zScale);
    const middle = models.hitPoint(icon, [], above, scene, () => 0.5, BLAST_SPREAD);
    const points = [middle];
    for (let i = 0; i < count; i++) points.push(models.hitPoint(icon, [], above, scene, random, BLAST_SPREAD) ?? middle);
    return points;
}

/** A blast's point now (the board's frame, lifted off the hull), or null with the model gone. */
function pointNow(models: Models, icon: ModelOwner, scene: Object3D, local: Vector3 | null): BlastPoint | null {
    const p = local ? models.modelPoint(icon, local, scene) : models.centrePoint(icon, scene);
    return p ? { x: p.x, y: p.y, z: p.z + BLAST_LIFT / (scene.scale.z || 1) } : null;
}

export class ShipExplosion3D {
    private readonly blasts: { container: Container; local: Vector3 | null; point: BlastPoint }[] = [];

    /**
     * The 3D explosion for the ship's model, or null (2D, no model shown): then the 2D one is used.
     * time: when it starts (as ShipExplosion's).
     * together (the cinematic replay): every blast at `time` or up to TOGETHER_SPREAD ms after it, none before the final one.
     */
    static create(scene: ThreeObject, icon: ModelOwner, time: number, webglScene: ExplosionScene | undefined = pageScene(), random: () => number = Math.random,
        together = false): ShipExplosion3D | null {
        // === true: the comparison tests' stand-in answers view3D with something truthy
        if (webglScene?.view3D !== true || !webglScene.shipModels || !webglScene.scene) return null;
        const length = webglScene.shipModels.modelLength(icon);
        if (!length) return null;
        let plan = blastPlan(length, random);
        if (together) plan = plan.map((blast) => ({ ...blast, delay: blast.at === 'centre' ? 0 : random() * TOGETHER_SPREAD }));
        const points = topPoints(webglScene.shipModels, icon, webglScene.scene, plan.length - 2, random);
        if (!points) return null;
        return new ShipExplosion3D(scene, plan, points, time, webglScene.shipModels, icon, webglScene.scene);
    }

    private constructor(scene: ThreeObject, plan: readonly Blast[], points: readonly (Vector3 | null)[], time: number,
        private readonly models: Models, private readonly icon: ModelOwner, private readonly space: Object3D) {
        const centre = pointNow(models, icon, space, null)!;
        for (const blast of plan) {
            const container = new window.ParticleEmitterContainer(scene, 100) as unknown as Container;
            new window.Explosion(container as never, { size: blast.size, position: { x: 0, y: 0 }, type: blast.type, time: time + blast.delay });
            const local = points[blast.at === 'centre' ? 0 : blast.at + 1] ?? null;
            this.blasts.push({ container, local, point: pointNow(models, icon, space, local) ?? centre });
        }
    }

    /** Each frame: draws the blasts, each at its point on the model as it is now (on the board's plane in 2D). */
    render(now: number, total: number, last: number, delta: number, zoom: unknown, view3D = pageScene()?.view3D === true): void {
        for (const blast of this.blasts) {
            blast.point = pointNow(this.models, this.icon, this.space, blast.local) ?? blast.point;
            const { container, point } = blast;
            container.setPosition(view3D ? point : { x: point.x, y: point.y });
            container.render(now, total, last, delta, zoom);
        }
    }

    cleanUp(): void {
        for (const { container } of this.blasts) container.cleanUp();
    }
}
