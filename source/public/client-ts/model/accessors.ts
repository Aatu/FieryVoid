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

/** The ship's moves, newest first (a copy; for walking back through the history): exactly the indices the legacy
 *  `for (i = ship.movement.length - 1; i >= 0; i--)` loops visited (see entriesNewestFirst). */
export function getMovesNewestFirst(ship: HasMovement): MovementEntry[] {
    return entriesNewestFirst(ship.movement).map(([, move]) => move);
}

/** The ship's moves, oldest first, for a for...of replacing a counted `for (i = 0; i < ship.movement.length; i++)` loop
 *  (see items: the same entries, the same failure on a missing list, nothing for a non-array). */
export function getMoves(ship: HasMovement): MovementEntry[] {
    return items(ship.movement);
}

/** The element type of an array or id-keyed object; `any` when the container itself is `any` (untyped legacy holders keep
 *  their old looseness instead of becoming `unknown`). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ValuesOf<C> = 0 extends (1 & C) ? any : C extends ArrayLike<infer U> ? U : C extends Record<string, infer U> ? U : never;

/** The element type of an array; `any` when the list itself is `any` (untyped legacy holders stay loose). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ElementOf<L> = 0 extends (1 & L) ? any : L extends readonly (infer U)[] ? U : never;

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

/** A holder's systems for a `for...of`, in id order, WITHOUT the holes. A ship's systems are an Array keyed by system id,
 *  and ids may skip numbers (SHIP_VARIANTS_PLAN.md: a removed system's id is never reused; a flight's craft start at 1),
 *  where `for...of` would hand the loop `undefined`. With no holes: the array itself, so a loop over it behaves exactly as
 *  before (its iterator re-reads the length). With holes: a copy of the systems, holes left out. */
export function systemList(holder: HasSystems): ShipSystem[] {
    const systems = holder.systems as ShipSystem[];
    if (!Array.isArray(systems)) return Object.values(systems || {}) as ShipSystem[];
    for (let i = 0; i < systems.length; i++) {
        if (!(i in systems)) return systems.filter(() => true); //filter skips holes
    }
    return systems;
}

/** One entry of a holder's systems by index or id key: what `holder.systems[key]` returned. TYPE-ODDITY: undefined
 *  for a missing key. */
export function getSystemAt(holder: HasSystems, key: number | string): ShipSystem {
    return (holder.systems as Record<string, ShipSystem>)[key as string] as ShipSystem;
}

/** A typed list for a `for...of` that replaces a counted `for (i = 0; i < list.length; i++) { let x = list[i]; ... }`
 *  loop. An array: the array itself (its iterator re-reads the length each step, as the loop did). Anything else (a test
 *  fixture's id-keyed object): what indices 0..length-1 give - nothing when `length` is undefined, as the loop ran zero
 *  times. A missing list: the same TypeError (`.length` of undefined). */
export function items<L>(list: L): ElementOf<L>[] {
    const arr = list as unknown as ElementOf<L>[];
    const count = arr.length;                // a missing list: the same TypeError as the counted loop
    if (Array.isArray(arr)) return arr;      // the list itself: its iterator re-reads the length, as the loop did
    const out: ElementOf<L>[] = [];          // not an array (an id-keyed object): what indices 0..length-1 give -
    for (let i = 0; i < count; i++) out.push(arr[i] as ElementOf<L>); // nothing when `length` is undefined
    return out;
}

/** A flight's craft: its `systems`, used as an array of fighters. TYPE-ODDITY: an id-keyed object on some flights, where
 *  array calls fail exactly as they did in legacy. */
export function getFighters(flight: HasSystems): Fighter[] {
    return flight.systems as unknown as Fighter[];
}

/** The first entry of a list: what `list[0]` returned. TYPE-ODDITY: undefined on an empty list. */
export function firstOf<L>(list: L): ElementOf<L> {
    return (list as unknown as ElementOf<L>[])[0] as ElementOf<L>;
}

/** The first DOM element of a jQuery set: what `$set[0]` returned. TYPE-ODDITY: undefined on an empty set. */
export function firstElement<T>(set: ArrayLike<T>): T {
    return set[0] as T;
}

/** One entry of a list by a for...in key: what `list[key]` returned. TYPE-ODDITY: undefined for a missing key. */
export function itemAt<L>(list: L, key: number | string): ElementOf<L> {
    return (list as unknown as Record<string, ElementOf<L>>)[key as string] as ElementOf<L>;
}

/** The last entry of a list: what `list[list.length - 1]` returned. TYPE-ODDITY: undefined on an empty list. */
export function lastOf<L>(list: L): ElementOf<L> {
    const arr = list as unknown as ElementOf<L>[];
    return arr[arr.length - 1] as ElementOf<L>;
}

/** `[index, entry]` pairs from the last to the first, for a backward loop that may splice out the CURRENT entry
 *  (`for (i = list.length - 1; i >= 0; i--) { let x = list[i]; ... list.splice(i, 1) }`): a snapshot of exactly the
 *  indices that loop visits (none for a non-array without a length); removing the current entry does not move the ones
 *  still to come. */
export function entriesNewestFirst<L>(list: L): Array<[number, ElementOf<L>]> {
    const arr = list as unknown as ElementOf<L>[];
    const out: Array<[number, ElementOf<L>]> = [];
    for (let i = arr.length - 1; i >= 0; i--) out.push([i, arr[i] as ElementOf<L>]); // exactly the counted loop's indices
    return out;
}


/** One value of an id-keyed table or PHP map by key: what `map[key]` returned. TYPE-ODDITY: undefined for a missing
 *  key (callers pass keys they got from the map itself). */
export function valueAt<C>(container: C, key: number | string): ValuesOf<NonNullable<C>> {
    return (container as unknown as Record<string, ValuesOf<NonNullable<C>>>)[key as string] as ValuesOf<NonNullable<C>>;
}

/** A count by key from a class-name count map (`allocatedAA`, `availableSpec`, ...: PHP `[]` when empty, an object of
 *  numbers by weapon class / specialist name otherwise): what `map[key]` returned. TYPE-ODDITY: undefined for a key the
 *  map lacks (legacy compares or adds it without a guard: undefined > 0 is false, undefined + 1 is NaN). */
export function countOf(map: Record<string, number>, key: string): number {
    return map[key] as number;
}
