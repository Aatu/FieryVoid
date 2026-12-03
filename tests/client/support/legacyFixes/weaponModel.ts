/** Legacy patches for the ts-client-fixes "weaponModel" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const weaponModelFixes: LegacyFix[] = [
    {
        file: 'client/model/EdfNetLinks.js',
        why: 'EdfNetLinks.resolve: the early return (no nets, fewer than 2) kept the previous call\'s refusals',
        find: `        if (!nets || nets.length < 2) return [];`,
        replace: `        if (!nets || nets.length < 2) {
            resolve.refusals = [];
            return [];
        }`
    },
    {
        file: 'client/model/weapon/customNexus.js',
        why: 'LaserArray is also defined (identically) in customDevelopment.js, which loads later on both pages and wins: this copy was dead',
        find: `var LaserArray = function  LaserArray(json, ship) {
    Weapon.call(this, json, ship);
};
LaserArray.prototype = Object.create(Weapon.prototype);
LaserArray.prototype.constructor =  LaserArray;
`,
        replace: ``
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'ElintScanner.getJealousQuota counted a ship by its FIRST Jealous array only; the server (getJealousElintQuota) counts a ship with any intact one',
        find: `		var array = ElintScanner.getJealousArray(other);
		if (array && !shipManager.systems.isDestroyed(other, array)) count++;
	});
	return Math.ceil(count / 4);`,
        replace: `		if (other.flight || !other.systems) return;
		for (var i in other.systems) {
			var system = other.systems[i];
			if (system instanceof ElintScanner && system.isJealousElint() && !shipManager.systems.isDestroyed(other, system)) {
				count++;
				return;
			}
		}
	});
	return Math.ceil(count / 4);`
    }
];
