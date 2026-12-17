// 3D view: a rolled ship's model is turned over (180 degrees round its long axis), as the game has it rolled (its
// sides swap). Outside replays the model follows the game's state (shipManager.movement.isRolled); a replay sets each
// ship's roll as its movement plays (ShipMovementAnimation: rolled as the turn opened, turning over through its move
// if it rolls in that turn), and the idle strategy hands it back to the game's state. Free of three (the 2D bundle).

const replayed = new WeakMap<object, number>();

/** The icon's roll as the replay shows it (radians, 0 upright .. PI rolled), or null: the game's state again. */
export function noteRoll(icon: object, angle: number | null): void {
    if (angle === null) replayed.delete(icon);
    else replayed.set(icon, angle);
}

/** The icon's model's roll, radians: the replay's if it set one, else rolled or not (isRolled). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rollOf(icon: object, ship: any): number {
    const angle = replayed.get(icon);
    if (angle !== undefined) return angle;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const movement = (window as any).shipManager?.movement;
    return ship && !ship.flight && movement?.isRolled?.(ship) ? Math.PI : 0;
}

/**
 * A replayed turn's roll: whether the ship was rolled as the turn opened, and whether it turns over during it (a
 * replay has only that turn's movement). As movement.isRolled / isRolling: an agile ship's rolls each turn it over
 * (counted up to the turn, then through it); any other ship is rolled for a turn its movement marks isRolled, and turns
 * over in a turn it spends rolling - one it was rolling into (isRolling), or began (a committed roll), not both: a roll
 * then stops it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rollInTurn(ship: any, turn: number): { start: boolean; flips: boolean } {
    const moves = Object.values(ship?.movement ?? {}) as { type?: string; turn?: number; commit?: boolean }[];
    if (ship?.agile) {
        const rolledBy = (last: number) => {
            let rolled = false;
            for (const m of moves) {
                if (m.turn === undefined || m.turn > last) continue;
                if (m.type === 'isRolled') rolled = true;
                if (m.type === 'roll') rolled = !rolled;
            }
            return rolled;
        };
        const start = rolledBy(turn - 1);
        return { start, flips: start !== rolledBy(turn) };
    }
    let start = false;
    let rolling = false;
    for (const m of moves) {
        if (m.turn != turn) continue;
        if (m.type === 'isRolled') start = true;
        if (m.type === 'isRolling') rolling = true;
        if (m.type === 'roll' && m.commit) rolling = !rolling;
    }
    return { start, flips: rolling };
}
