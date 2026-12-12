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

/** The icon's lost sections' arcs (ShipIcon.setLostSections). */
export function noteLostArcs(icon: object, lost: readonly LostArc[]): void {
    damages.set(icon, { lost: lost.map((arc) => ({ start: arc.start, end: arc.end })) });
}
