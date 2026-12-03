/** Legacy patches for the ts-client-fixes "weaponOrders" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const weaponOrdersFixes: LegacyFix[] = [
    {
        file: 'client/weaponManager.js',
        why: 'selectWeapon: pass true, not the global window.alert, as checkConflictingFireOrder\'s alert flag (same truthiness)',
        find: `        if (weaponManager.checkConflictingFireOrder(ship, weapon, alert)) {`,
        replace: `        if (weaponManager.checkConflictingFireOrder(ship, weapon, true)) {`
    },
    {
        file: 'client/weaponManager.js',
        why: 'selectWeapon: the flight-only loop tested `i < ship.systems.systems` (undefined) and never ran: removed',
        find: `        if (ship.shipSizeClass < 0) {
            for (var i = 0; i < ship.systems.length; i++) {
                for (var b = 0; i < ship.systems.systems; b++) {
                    if (ship.systems[i].systems[b].weapon) {
                        gamedata.selectedSystems.push(ship.systems[i].systems[b].weapon);
                        webglScene.customEvent('WeaponSelected', {
                            ship: ship,
                            weapon: ship.systems[i].systems[b].weapon
                        });
                    }
                }
            }
        }
`,
        replace: ``
    },
    {
        file: 'client/weaponManager.js',
        why: 'targetingShipTooltip: ask getShipHittingSide about a pod\'s host only once the host is known (it threw on null)',
        find: `                var hostSections = weaponManager.getShipHittingSide(selectedShip, hostShip);
                if (hostShip) {`,
        replace: `                if (hostShip) {
                    var hostSections = weaponManager.getShipHittingSide(selectedShip, hostShip);`
    }
];
