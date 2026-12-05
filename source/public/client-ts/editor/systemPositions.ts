// Ship editor: where each of a ship's systems sits on its 3D model (weapon mounts for the fire
// animations later; inside systems too). Picked by clicking a system in the ship window, then
// typing x, y, z; a white sphere marks the point on the model.
//
// Coordinates are in the model's own frame: the .glb's, which for these models is Blender's world
// frame (Z up, metres as exported, the object's location included). So a value read off an empty
// placed in Blender can be typed in as it is, and a change of modelScale or of the fit to the
// image does not move the points.
//
// Kept in the class's img/3d/ships.json entry ("systems": { id: [x, y, z] }, shipModelCatalog.ts) and
// saved with the model panel's Save. A system is kept once its position is set (typed, or "To model
// centre"); one only looked at starts at the model's centre and is not kept.
import { Box3, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, Vector3 } from 'three';
import type { ShipModelCatalog, SystemPositionsEntry } from '../renderer/shipModelCatalog';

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

/** Kept to a thousandth of a model unit (finer than the panel's inputs show). */
const roundTo = (value: number) => Math.round(value * 1000) / 1000;

/** Where positions are kept: by class, { id: [x, y, z] }. */
export interface PositionStore {
    read(phpclass: string): SystemPositionsEntry;
    write(phpclass: string, systems: SystemPositionsEntry): void;
}

/** In memory only (tests, a page without the catalog). */
export function memoryStore(): PositionStore {
    const byClass = new Map<string, SystemPositionsEntry>();
    return {
        read: (phpclass) => structuredClone(byClass.get(phpclass) ?? {}),
        write: (phpclass, systems) => { byClass.set(phpclass, structuredClone(systems)); }
    };
}

/**
 * In the class's ships.json entry (its "systems"), as the model panel's Save writes it: a class
 * with no entry (no model) keeps none. onChange: something was written.
 */
export function catalogStore(catalog: Pick<ShipModelCatalog, 'entry' | 'set'>, onChange?: () => void): PositionStore {
    return {
        read: (phpclass) => catalog.entry(phpclass)?.systems ?? {},
        write: (phpclass, systems) => {
            const entry = catalog.entry(phpclass);
            if (!entry) return;
            entry.systems = systems;
            catalog.set(phpclass, entry);
            onChange?.();
        }
    };
}

/** The ships' system positions, by class and system id. */
export class SystemPositions {
    constructor(private readonly store: PositionStore = memoryStore()) { }

    get(phpclass: string, id: number | string): Position | undefined {
        const at = this.store.read(phpclass)[String(id)];
        return at && { x: at[0], y: at[1], z: at[2] };
    }

    /** The system's position, or (not kept until set) the model's centre. */
    getOrCentre(phpclass: string, id: number | string, box: Box3 | null): Position {
        return this.get(phpclass, id) ?? (box ? modelCentre(box) : { x: 0, y: 0, z: 0 });
    }

    set(phpclass: string, id: number | string, position: Position): void {
        const systems = this.store.read(phpclass);
        systems[String(id)] = [roundTo(position.x), roundTo(position.y), roundTo(position.z)];
        this.store.write(phpclass, systems);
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
