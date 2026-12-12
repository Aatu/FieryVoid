// What each ship's 3D model shows of its damage (modelDamage.ts draws it): the arcs of its lost sections and the share
// of its structure lost, kept by icon. Kept apart from ShipIcon so the icon stays as the legacy one was (its compare
// test), and free of three so the 2D view's bundle does not grow. ShipIcon.setLostSections notes the arcs it works
// out (after any roll), the animation strategies the wear, each as of the turn the board shows.
import { valuesOf } from '../model/accessors';

/** A lost section: its structure block's arc, game bearings (clockwise from the prow, degrees). */
export interface LostArc { start: number; end: number }

/** What a ship's model shows of its damage. */
export interface ModelDamage {
    /** 0..1: the share of the ship's structure lost. */
    wear: number;
    lost: readonly LostArc[];
}

const damages = new WeakMap<object, ModelDamage>();

/** The icon's damage as its model shows it (none: undamaged). */
export function modelDamageOf(icon: object): ModelDamage | undefined {
    return damages.get(icon);
}

/** The icon's lost sections' arcs (ShipIcon.setLostSections). */
export function noteLostArcs(icon: object, lost: readonly LostArc[]): void {
    damages.set(icon, { wear: damages.get(icon)?.wear ?? 0, lost: lost.map((arc) => ({ start: arc.start, end: arc.end })) });
}

/** The icon's wear (structureWear). */
export function noteWear(icon: object, wear: number): void {
    const was = damages.get(icon);
    if ((was?.wear ?? 0) === wear) return;
    damages.set(icon, { wear, lost: was?.lost ?? [] });
}

/**
 * The share (0..1) of a ship's structure lost: every structure block's damage over their total. beforeTurn, if given,
 * counts only damage taken on an EARLIER turn (what a replay of that turn opens with, as ShipIcon.getLostSections).
 * Flights, and anything without structure: 0.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function structureWear(ship: any, beforeTurn?: number): number {
    if (!ship || ship.flight || !ship.systems) return 0;
    let lost = 0;
    let total = 0;
    for (const system of valuesOf(ship.systems)) {
        if (!system || system.name !== 'structure' || !(system.maxhealth > 0)) continue;
        let damage = 0;
        for (const entry of valuesOf(system.damage)) {
            if (beforeTurn !== undefined && !(entry.turn < beforeTurn)) continue;
            damage += (entry.damage - entry.armour) || 0;
        }
        lost += Math.min(Math.max(damage, 0), system.maxhealth);
        total += system.maxhealth;
    }
    return total > 0 ? lost / total : 0;
}
