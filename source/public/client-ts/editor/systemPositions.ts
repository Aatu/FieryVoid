// Ship editor: where each of a ship's systems sits on its 3D model (weapon mounts for the fire
// animations later; inside systems too). Picked by clicking a system in the ship window, then
// typing x, y, z; a white sphere marks the point on the model.
//
// Coordinates are in the model's own frame: the .glb's, which for these models is Blender's world
// frame (Z up, metres as exported, the object's location included). So a value read off an empty
// placed in Blender can be typed in as it is, and a change of modelScale or of the fit to the
// image does not move the points.
//
// Kept in memory for now (lost on reload); saving them is the next step.
import { Box3, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, Vector3 } from 'three';

export interface Position { x: number; y: number; z: number }

/** What the editor reads of a ship-window system (the lobby's Ship systems). */
export interface PickedSystem { id: number | string; name?: string; displayName?: string; location?: number }

/** The marker's radius, as a share of the model's longest side. */
export const MARKER_SIZE = 0.02;
/** How the marker shows through the hull: a faint sphere drawn over it, so a system inside still shows. */
export const MARKER_HIDDEN_OPACITY = 0.35;
/** Drawn after the models (their renderLayer is 1), so the see-through sphere is not painted over. */
const MARKER_LAYER = 2;

const LOCATION_NAMES: Record<number, string> = { 0: 'Primary', 1: 'Front', 2: 'Aft', 3: 'Port', 4: 'Starboard' };

/** "Twin Array (front)": a system's name and section, for the editor's panel. */
export function systemLabel(system: PickedSystem): string {
    const name = system.displayName || system.name || `System ${system.id}`;
    const location = system.location === undefined ? undefined : LOCATION_NAMES[system.location];
    return location ? `${name} (${location})` : name;
}

/** A system's key: its ship class and id (the id is the system's order in the PHP class, for now). */
export function systemKey(phpclass: string, system: PickedSystem): string {
    return `${phpclass}#${system.id}`;
}

/** A new system starts at the middle of the model. */
export function modelCentre(box: Box3): Position {
    const centre = box.getCenter(new Vector3());
    return { x: centre.x, y: centre.y, z: centre.z };
}

/** The positions set so far, by systemKey. */
export class SystemPositions {
    private readonly positions = new Map<string, Position>();

    get(key: string): Position | undefined {
        const position = this.positions.get(key);
        return position && { ...position };
    }

    /** The system's position, or (stored as its start) the model's centre. */
    getOrStart(key: string, box: Box3 | null): Position {
        let position = this.positions.get(key);
        if (!position) {
            position = box ? modelCentre(box) : { x: 0, y: 0, z: 0 };
            this.positions.set(key, position);
        }
        return { ...position };
    }

    set(key: string, position: Position): void {
        this.positions.set(key, { ...position });
    }

    /** Every position set, for showing or saving: { key: [x, y, z] }. */
    toJSON(): Record<string, [number, number, number]> {
        const out: Record<string, [number, number, number]> = {};
        for (const [key, p] of this.positions) out[key] = [p.x, p.y, p.z];
        return out;
    }
}

/**
 * The white sphere at the selected system, a child of the model so it moves, turns and scales
 * with it: one solid sphere where the point is in view, and a faint one drawn over everything, so
 * a point inside the hull still shows.
 */
export class SystemMarker {
    readonly root = new Object3D();
    readonly solid: Mesh;
    readonly hidden: Mesh;

    constructor() {
        const geometry = new SphereGeometry(1, 16, 12);
        // transparent at full opacity: drawn in the transparent pass with the models, in layer order
        this.solid = new Mesh(geometry, new MeshBasicMaterial({ color: 0xffffff, transparent: true }));
        this.hidden = new Mesh(geometry, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: MARKER_HIDDEN_OPACITY, depthTest: false, depthWrite: false }));
        this.root.name = 'systemMarker';
        this.root.add(this.solid, this.hidden);
        this.root.traverse((object) => {
            object.userData.renderLayer = MARKER_LAYER;
            object.userData.solid3D = true; // keeps its own depth test (drawOrder.ts)
        });
        this.root.visible = false;
    }

    /** Puts the marker on model at position (model frame), sized to the model; hides it with no model or position. */
    place(model: { model: Object3D; box: Box3 } | null, position: Position | null): void {
        if (!model || !position) {
            this.root.visible = false;
            return;
        }
        if (this.root.parent !== model.model) model.model.add(this.root);
        const size = model.box.getSize(new Vector3());
        this.root.scale.setScalar(Math.max(size.x, size.y, size.z) * MARKER_SIZE);
        this.root.position.set(position.x, position.y, position.z);
        this.root.visible = true;
    }
}
