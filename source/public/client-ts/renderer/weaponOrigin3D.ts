// 3D view: where a shot leaves its ship. A system with a position set in the ship editor (img/3d/ships.json
// "systems", editor/systemPositions.ts) fires from that point on the ship's 3D model; anything else
// (2D view, no model, no position) keeps the 2D origin.
import type { Object3D } from 'three';
import type { ShipModels3D, ModelledIcon } from './shipModels3D';

/** A point in the board's frame: x, y game coordinates, z the board's own (pressed in 3D). */
export interface BoardPoint { x: number; y: number; z: number }

/** What this reads of window.webglScene. */
export interface OriginScene { view3D?: boolean; shipModels?: Pick<ShipModels3D, 'systemPoint'>; scene?: Object3D }

/** The system's point on its ship's model in the 3D view, or null. */
export function systemOrigin3D(shooter: unknown, systemId: number | string | undefined,
    webglScene: OriginScene | undefined = (window as unknown as { webglScene?: OriginScene }).webglScene): BoardPoint | null {
    // === true: the comparison tests' recording stand-in answers anything with something truthy
    if (webglScene?.view3D !== true || !webglScene.shipModels || !webglScene.scene || !shooter || systemId === undefined) return null;
    const point = webglScene.shipModels.systemPoint(shooter as ModelledIcon, systemId, webglScene.scene);
    return point ? { x: point.x, y: point.y, z: point.z } : null;
}
