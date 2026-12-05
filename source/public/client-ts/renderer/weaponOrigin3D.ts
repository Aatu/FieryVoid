// 3D view: where a shot leaves its ship and where it lands.
// - Leaves: a system with a position set in the ship editor (img/3d/ships.json "systems",
//   editor/systemPositions.ts) fires from that point on the ship's 3D model; a ship with a model but
//   no position for it, from the model's middle (the hull hides the beam inside it).
// - Lands (ModelImpact): on the target's model, at one of the damaged systems that has a position
//   (structure never counts: the caller leaves it out), else at a random spot on the hull - where
//   the shot from the weapon first meets the hull (ShipModels3D.hitPoint).
// Anything else (2D view, no model) keeps the 2D points.
import { Vector3, type Object3D } from 'three';
import type { ShipModels3D, ModelledIcon } from './shipModels3D';
import { RAISED_EFFECT_LAYER } from './drawOrder';

/** A point in the board's frame: x, y game coordinates, z the board's own (pressed in 3D). */
export interface BoardPoint { x: number; y: number; z: number }

/** What this reads of window.webglScene. */
export interface OriginScene {
    view3D?: boolean;
    shipModels?: Pick<ShipModels3D, 'systemPoint' | 'centrePoint' | 'hitPoint' | 'modelPoint'>;
    scene?: Object3D;
}

const pageScene = () => (window as unknown as { webglScene?: OriginScene }).webglScene;

/** The 3D view's models and scene, or null (2D, not set up). */
function view3D(webglScene: OriginScene | undefined): Required<Pick<OriginScene, 'shipModels' | 'scene'>> | null {
    // === true: the comparison tests' recording stand-in answers anything with something truthy
    if (webglScene?.view3D !== true || !webglScene.shipModels || !webglScene.scene) return null;
    return { shipModels: webglScene.shipModels, scene: webglScene.scene };
}

const toBoard = (point: Vector3 | null): BoardPoint | null => (point ? { x: point.x, y: point.y, z: point.z } : null);

/** The system's point on its ship's model in the 3D view, else the model's middle; null without a model (or in 2D). */
export function systemOrigin3D(shooter: unknown, systemId: number | string | undefined, webglScene: OriginScene | undefined = pageScene()): BoardPoint | null {
    const view = view3D(webglScene);
    if (!view || !shooter) return null;
    const icon = shooter as ModelledIcon;
    const point = systemId === undefined ? null : view.shipModels.systemPoint(icon, systemId, view.scene);
    return toBoard(point ?? view.shipModels.centrePoint(icon, view.scene));
}

/**
 * Where one shot lands on its target's model in the 3D view. Picked once, from the first shooter
 * point it is asked with, and kept in the model's own frame, so it stays on the same spot of the hull.
 */
export class ModelImpact {
    private local: Vector3 | null = null;

    /** systemIds: the systems the shot damaged, structure left out (a structure hit lands anywhere on the hull). */
    constructor(private readonly target: unknown, private readonly systemIds: readonly (number | string)[], private readonly random: () => number = Math.random) { }

    /** The impact in the board's frame, or null (2D, no model). from: where the shot leaves, in the board's frame. */
    point(from: BoardPoint, webglScene: OriginScene | undefined = pageScene()): BoardPoint | null {
        const view = view3D(webglScene);
        if (!view || !this.target) return null;
        const icon = this.target as ModelledIcon;
        this.local ??= view.shipModels.hitPoint(icon, this.systemIds, new Vector3(from.x, from.y, from.z), view.scene, this.random);
        return this.local ? toBoard(view.shipModels.modelPoint(icon, this.local, view.scene)) : null;
    }
}

/**
 * Effect meshes up off the board (3D) are drawn with the models (drawOrder.ts): after them and
 * depth-tested, so a hull hides only what is behind it; additive light, they write no depth. Back on
 * the board, they go back to the board's way (and their own depthWrite).
 */
export function raiseMeshes(meshes: readonly Object3D[], raised: boolean): void {
    for (const mesh of meshes) {
        const data = mesh.userData;
        if (Boolean(data.solid3D) === raised) continue;
        const material = (mesh as Object3D & { material: { depthWrite: boolean } }).material;
        if (raised) {
            data.solid3D = true;
            data.renderLayer = RAISED_EFFECT_LAYER;
            data.depthWriteFlat = material.depthWrite;
            material.depthWrite = false;
        } else {
            delete data.solid3D;
            delete data.renderLayer;
            material.depthWrite = data.depthWriteFlat as boolean;
            delete data.depthWriteFlat;
        }
    }
}

/** A particle pool's meshes (ParticleEmitterContainer), for raiseMeshes. */
export function emitterMeshes(container: { emitters?: readonly { emitter: { mesh: Object3D } }[] } | null | undefined): Object3D[] {
    return (container?.emitters ?? []).map((entry) => entry.emitter.mesh);
}
