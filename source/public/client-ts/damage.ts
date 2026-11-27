// Port of client/damage.js (published as window.damageManager on game.php and gamelobby.php).
// shipManager is still legacy, read from window at call time.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ship = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type System = any;

export const damageManager = {

    getDamage: function getDamage(ship: Ship, system: System): number {
        let damage = 0;
        if (system == null) {
            throw new Error("system null");
        }
        for (const i in system.damage) {
            const damageEntry = system.damage[i];

            const d = damageEntry.damage - damageEntry.armour;
            //if (d < 0) d = 0; //healing is possible!

            damage += d;
        }

        if (damage > system.maxhealth) damage = system.maxhealth;

        return damage;
    },

    getTurnDestroyed: function getTurnDestroyed(ship: Ship, system: System): number | null {
        if (!system) return null;
        let turnDestroyed: number | null = null;

        for (const i in system.damage) {
            const damageEntry = system.damage[i];

            //can undestroy - so return LAST destroyed... and look for undestroyed, too!
            if (damageEntry.destroyed) {
                turnDestroyed = damageEntry.turn;
            } else if (damageEntry.undestroyed) {
                turnDestroyed = null;
            }
        }
        if (turnDestroyed !== null) return turnDestroyed;

        const shipManager = window.shipManager;
        if (system.fighter) {
            let crit = shipManager.criticals.getCritical(system, "DisengagedFighter");
            if (!crit) crit = shipManager.criticals.getCritical(system, "DockedFighter");
            //Hangar Ops Stage 21.7: a fighter launched out of a docked flight as a
            //"- Split" row is gone from this flight too (mirrors the server isDestroyed
            //fold), so it counts as turn-destroyed here for icon/health rendering.
            if (!crit) crit = shipManager.criticals.getCritical(system, "SplitLaunchedFighter");
            if (crit) {
                return crit.turn;
            } else {
                return null;
            }
        }

        const stru = shipManager.systems.getStructureSystem(ship, system.location);
        if (stru && stru != system) {
            return damageManager.getTurnDestroyed(ship, stru);
        }

        return null;
    }
};
