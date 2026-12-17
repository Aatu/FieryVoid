// 3D view: where a shot leaves its ship and where it lands.
// - Leaves: a system with a position set in the ship editor (img/3d/ships.json "systems",
//   editor/systemPositions.ts) fires from that point on the ship's 3D model; a ship with a model but
//   no position for it, from the model's middle (the hull hides the beam inside it).
// - Lands (ModelImpact): on the target's model, at one of the damaged systems that has a position
//   (structure never counts: the caller leaves it out), else at a random spot on the hull - where
//   the shot from the weapon first meets the hull (ShipModels3D.hitPoint).
// - Fighters: a flight has no model of its own, each fighter has one. A shot leaves from the fighter
//   whose craft carries the weapon; a hit lands on the fighter the shot damaged, else on one picked
//   at random for that shot.
// Anything else (2D view, no model) keeps the 2D points.
import { Vector3, type Object3D } from 'three';
import type { ShipModels3D, ModelledIcon, ModelOwner } from './shipModels3D';
import { raiseMeshes } from './drawOrder';

export { raiseMeshes };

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

/**
 * A flight's icon (FlightIcon): its fighters (sparse, by their craft's id), each drawn by the sprite
 * at its location (fighterSprites).
 */
interface FlightIcon { ship: ModelledIcon['ship'] & { systems?: unknown }; fighters: readonly Fighter[]; fighterSprites?: readonly (object | undefined)[] }
interface Fighter { id: number | string; destroyed?: boolean; location?: number }
interface SystemLike { id: number | string; systems?: unknown }

const isFlight = (icon: unknown): icon is FlightIcon => Array.isArray((icon as Partial<FlightIcon> | null)?.fighters);
const fightersOf = (flight: FlightIcon): Fighter[] => Object.values(flight.fighters);
const spriteOf = (flight: FlightIcon, fighter: Fighter): object | undefined =>
    (fighter.location === undefined ? undefined : flight.fighterSprites?.[fighter.location]);
const systemsOf = (holder: { systems?: unknown }): SystemLike[] => Object.values((holder.systems ?? {}) as Record<string, SystemLike>);
const sameId = (a: number | string, b: number | string) => String(a) === String(b);

/** The flight's fighter whose craft is, or carries, one of the systems; undefined if none. */
export function fighterWith(flight: FlightIcon, systemIds: readonly (number | string)[]): Fighter | undefined {
    const craft = systemsOf(flight.ship).find((c) => systemIds.some((id) => sameId(c.id, id) || systemsOf(c).some((s) => sameId(s.id, id))));
    return craft ? fightersOf(flight).find((f) => sameId(f.id, craft.id)) : undefined;
}

/** The flight's fighters still flying (drawn), else all of them. */
function flyingFighters(flight: FlightIcon): readonly Fighter[] {
    const all = fightersOf(flight);
    const flying = all.filter((f) => !f.destroyed && spriteOf(flight, f));
    return flying.length ? flying : all;
}

/** A fighter as a model owner (ShipModels3D's lookups), or null without a sprite. */
function fighterModel(flight: FlightIcon, fighter: Fighter | undefined): ModelOwner | null {
    const sprite = fighter && spriteOf(flight, fighter);
    return sprite ? { ship: flight.ship, fighterSprite: sprite } : null;
}

/**
 * Whose model a point is on: a ship's own; for a flight, the fighter carrying the system (systemId),
 * else its first flying fighter.
 */
function ownerOf(icon: unknown, systemId: number | string | undefined): ModelOwner | null {
    if (!isFlight(icon)) return icon as ModelledIcon;
    const fighter = (systemId === undefined ? undefined : fighterWith(icon, [systemId])) ?? flyingFighters(icon)[0];
    return fighterModel(icon, fighter);
}

const toBoard = (point: Vector3 | null): BoardPoint | null => (point ? { x: point.x, y: point.y, z: point.z } : null);

/** The system's point on its ship's model in the 3D view, else the model's middle; null without a model (or in 2D). */
export function systemOrigin3D(shooter: unknown, systemId: number | string | undefined, webglScene: OriginScene | undefined = pageScene()): BoardPoint | null {
    const view = view3D(webglScene);
    if (!view || !shooter) return null;
    const icon = ownerOf(shooter, systemId);
    if (!icon) return null;
    const point = systemId === undefined ? null : view.shipModels.systemPoint(icon, systemId, view.scene);
    return toBoard(point ?? view.shipModels.centrePoint(icon, view.scene));
}

/**
 * Where one shot lands on its target's model in the 3D view. Picked once, from the first shooter
 * point it is asked with, and kept in the model's own frame, so it stays on the same spot of the hull.
 */
export class ModelImpact {
    private local: Vector3 | null = null;
    /** The model it lands on: the target ship's, or one fighter's of a target flight (picked once). */
    private owner: ModelOwner | null | undefined;

    /**
     * systemIds: the systems the shot damaged, structure left out (a structure hit lands anywhere on
     * the hull). On a flight: the fighter damaged, else one at random, anywhere on its hull.
     */
    constructor(private readonly target: unknown, private readonly systemIds: readonly (number | string)[], private readonly random: () => number = Math.random) { }

    /** The impact in the board's frame, or null (2D, no model). from: where the shot leaves, in the board's frame. */
    point(from: BoardPoint, webglScene: OriginScene | undefined = pageScene()): BoardPoint | null {
        const view = view3D(webglScene);
        if (!view || !this.target) return null;
        if (this.owner === undefined) this.owner = this.landsOn(this.target);
        const icon = this.owner;
        if (!icon) return null;
        const aimAt = isFlight(this.target) ? [] : this.systemIds;
        this.local ??= view.shipModels.hitPoint(icon, aimAt, new Vector3(from.x, from.y, from.z), view.scene, this.random);
        return this.local ? toBoard(view.shipModels.modelPoint(icon, this.local, view.scene)) : null;
    }

    private landsOn(target: unknown): ModelOwner | null {
        if (!isFlight(target)) return target as ModelledIcon;
        const flying = flyingFighters(target);
        const picked = fighterWith(target, this.systemIds) ?? flying[Math.min(flying.length - 1, Math.floor(this.random() * flying.length))];
        return fighterModel(target, picked);
    }
}

/** A particle pool's meshes (ParticleEmitterContainer), for raiseMeshes. */
export function emitterMeshes(container: { emitters?: readonly { emitter: { mesh: Object3D } }[] } | null | undefined): Object3D[] {
    return (container?.emitters ?? []).map((entry) => entry.emitter.mesh);
}
