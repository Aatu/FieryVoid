import type { ShipSystem } from "../../../model/shipSystem";

/* Ramming is an action, not a system: the ship windows leave its icon out (it stays in the weapon list at the bottom of the
   screen) and print its damage among the ship's stats instead. */
export const isRamming = (system: ShipSystem) => system.name === 'RammingAttack';

/* "74-295", or null for a unit that cannot ram. */
export const rammingDamage = (systems: ShipSystem[] | Record<string, ShipSystem> | null | undefined): string | null => {
    const ram = Object.values(systems || {}).find(system => Boolean(system) && isRamming(system));
    const damage = ram && ram.data ? ram.data["Damage"] : null;
    return damage === null || damage === undefined || damage === '' ? null : String(damage);
};
