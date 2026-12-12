// What each ship's 3D model shows of its damage (modelDamage.ts draws it): the arcs of its lost sections, kept by icon. Kept apart from ShipIcon so the icon stays as the legacy one was (its compare
// test), and free of three so the 2D view's bundle does not grow. ShipIcon.setLostSections notes the arcs it works
// out (after any roll), as of the moment the board shows.
/** A lost section: its structure block's arc, game bearings (clockwise from the prow, degrees). */
export interface LostArc { start: number; end: number }

/** What a ship's model shows of its damage. */
export interface ModelDamage {
    lost: readonly LostArc[];
}

const damages = new WeakMap<object, ModelDamage>();

/** The icon's damage as its model shows it (none: undamaged). */
export function modelDamageOf(icon: object): ModelDamage | undefined {
    return damages.get(icon);
}

/**
 * The icon's lost sections' arcs (ShipIcon.setLostSections), as the game gives them after any roll. rolled: the ship
 * is rolled - the 2D image is mirrored then, but the 3D model is not, so the arcs are mirrored back onto the hull's
 * own sides (a lost starboard stays on the model's starboard).
 */
export function noteLostArcs(icon: object, lost: readonly LostArc[], rolled = false): void {
    damages.set(icon, { lost: lost.map((arc) => rolled ? { start: (360 - arc.end) % 360, end: (360 - arc.start) % 360 } : { start: arc.start, end: arc.end }) });
}
