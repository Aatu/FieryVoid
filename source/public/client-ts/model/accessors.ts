// Named accessors for recurring reads of server data arrays (types track session 10).
//
// Why: under noUncheckedIndexedAccess `ship.movement[ship.movement.length - 1]` is `MovementEntry | undefined`, and
// legacy reads it without a guard in dozens of places. A `!` at each read is an unchecked claim repeated everywhere; a
// helper states the assumption ONCE, under a name. Pure functions with no `window` access, so a real `import` is safe:
// the comparison tests swap collaborators through `window`, and these have none.
//
// Behaviour: each returns exactly what the index read it replaced returned - including undefined on an empty list, and
// the same TypeError on a missing ship - so legacy parity holds. They do not throw or log yet (that would change
// behaviour while the comparison tests run against legacy). After the switch-over they can grow real guards, or
// become methods of a collection class (refactor list).
import type { MovementEntry } from '../types/entries';
import type { PhpMap } from '../types/ship';
import type { Fighter, ShipSystem } from './shipSystem';

interface HasMovement {
    movement: MovementEntry[];
}

/** The ship's latest move. TYPE-ODDITY: undefined for a ship with no moves (every real ship has its start/deploy move). */
export function getLastMove(ship: HasMovement): MovementEntry {
    return ship.movement[ship.movement.length - 1] as MovementEntry;
}

/** The move before the latest. TYPE-ODDITY: undefined for a ship with fewer than two moves. */
export function getPreviousMove(ship: HasMovement): MovementEntry {
    return ship.movement[ship.movement.length - 2] as MovementEntry;
}

/** The ship's first move (its start or deploy entry). TYPE-ODDITY: undefined for a ship with no moves. */
export function getFirstMove(ship: HasMovement): MovementEntry {
    return ship.movement[0] as MovementEntry;
}

/** A base's rotation row: bases keep their rotation direction (value -1 / 1) in their second move (setRotation, doRotate).
 *  TYPE-ODDITY: undefined for a unit with fewer than two moves. */
export function getRotationMove(ship: HasMovement): MovementEntry {
    return ship.movement[1] as MovementEntry;
}

/** A thrust amount by system id or direction from an `assignedThrust` / `requiredThrust` list (PHP id-keyed arrays: null
 *  in the gaps). TYPE-ODDITY: null or undefined at a gap; legacy uses the value in arithmetic without a guard (null -> 0,
 *  undefined -> NaN), exactly as this returns it. */
export function getThrust(list: Array<number | null>, index: number | string): number {
    return list[index as number] as number;
}

/** The ship's moves, newest first (a copy; for walking back through the history). Reads `.length` first, as the legacy
 *  `for (i = ship.movement.length - 1; ...)` loops did, so a missing list fails with the same TypeError. */
export function getMovesNewestFirst(ship: HasMovement): MovementEntry[] {
    const count = ship.movement.length;
    return ship.movement.slice(0, count).reverse();
}

/** The ship's moves, oldest first (the list itself, not a copy). Reads `.length` first, as the counted
 *  `for (i = 0; i < ship.movement.length; i++)` loops it replaces did, so a missing list fails with the same TypeError. */
export function getMoves(ship: HasMovement): MovementEntry[] {
    void ship.movement.length;
    return ship.movement;
}

/** The element type of an array or id-keyed object; `any` when the container itself is `any` (untyped legacy holders keep
 *  their old looseness instead of becoming `unknown`). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ValuesOf<C> = 0 extends (1 & C) ? any : C extends ArrayLike<infer U> ? U : C extends Record<string, infer U> ? U : never;

/** `Object.values(container || {})`: the values of an array or a PHP id-keyed object, in for...in order (index order for
 *  arrays; holes skipped), and nothing for a missing container - exactly what the old for...in loops walked. */
export function valuesOf<C>(container: C): ValuesOf<NonNullable<C>>[] {
    return Object.values(container || {}) as ValuesOf<NonNullable<C>>[];
}

interface HasSystems {
    systems?: ShipSystem[] | PhpMap<ShipSystem>;
}

/** A holder's systems where legacy treats them as an ARRAY (forEach, filter, for...of, length): the list itself, not a
 *  copy. TYPE-ODDITY: a flight's craft (or a craft's weapons) may be an id-keyed object, where these calls would fail
 *  exactly as they did in legacy. */
export function getSystemArray(holder: HasSystems): ShipSystem[] {
    return holder.systems as ShipSystem[];
}

/** One entry of a holder's systems by index or id key: what `holder.systems[key]` returned. TYPE-ODDITY: undefined
 *  for a missing key. */
export function getSystemAt(holder: HasSystems, key: number | string): ShipSystem {
    return (holder.systems as Record<string, ShipSystem>)[key as string] as ShipSystem;
}

/** A typed list for a `for...of` that replaces a counted `for (i = 0; i < list.length; i++) { let x = list[i]; ... }`
 *  loop: the list itself (an array iterator re-reads the length each step, as the counted loop did). Reads `.length`
 *  first so a missing list fails with the same TypeError. */
export function items<T>(list: T[]): T[] {
    void list.length;
    return list;
}

/** A flight's craft: its `systems`, used as an array of fighters. TYPE-ODDITY: an id-keyed object on some flights, where
 *  array calls fail exactly as they did in legacy. */
export function getFighters(flight: HasSystems): Fighter[] {
    return flight.systems as unknown as Fighter[];
}

