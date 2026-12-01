import type { Ship } from '../ship';
// Port of client/model/weapon/ammoWeapons.js (direct-fire ammunition weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createAmmoWeaponsClasses(target: Window): Record<string, Any> {

    const DirectWeaponAmmo: Any = function DirectWeaponAmmo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    DirectWeaponAmmo.prototype = Object.create(target.Weapon.prototype);
    DirectWeaponAmmo.prototype.constructor = DirectWeaponAmmo;

    const AmmoHeavyRailGun: Any = function AmmoHeavyRailGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AmmoHeavyRailGun.prototype = Object.create(target.Weapon.prototype);
    AmmoHeavyRailGun.prototype.constructor = AmmoHeavyRailGun;

    const AmmoMediumRailGun: Any = function AmmoMediumRailGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AmmoMediumRailGun.prototype = Object.create(target.Weapon.prototype);
    AmmoMediumRailGun.prototype.constructor = AmmoMediumRailGun;

    const AmmoLightRailGun: Any = function AmmoLightRailGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AmmoLightRailGun.prototype = Object.create(target.Weapon.prototype);
    AmmoLightRailGun.prototype.constructor = AmmoLightRailGun;

    return { DirectWeaponAmmo, AmmoHeavyRailGun, AmmoMediumRailGun, AmmoLightRailGun };
}
