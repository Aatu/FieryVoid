import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/ammo.js (ammunition-firing weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createAmmoClasses(target: Window): Record<string, Any> {

    // Stays a constructor function (classes batch 13): it sets range, hitChanceMod and damage BEFORE the parent call,
    // which a class can't (no `this` before super). Setting them after super only where the JSON lacked them would
    // give the same values (damage too: ShipSystem's `[]` default only applies to an undefined damage, so legacy keeps
    // 0), but not the same own-key order (legacy: range, hitChanceMod, damage first, before ship and the JSON keys),
    // which for...in over a system shows. So it runs the Weapon construction on its own `this` with Weapon.init (classes batch 14).
    const Ammo: Any = function Ammo(this: Any, json: WeaponData, ship: Ship) {
        this.range = 0;
        this.hitChanceMod = 0;
        this.damage = 0;

        window.Weapon.init(this, json, ship);
    };
    Ammo.prototype = Object.create(target.Weapon.prototype);
    Ammo.prototype.constructor = Ammo;

    Ammo.prototype.getRange = function () {
        return this.range;
    };

    Ammo.prototype.getHitChanceMod = function () {
        return this.hitChanceMod;
    };

    Ammo.prototype.getDamage = function () {
        return this.damage;
    };

    class BasicMissile extends Ammo {
        constructor() {
            super();
            this.range = 20;
            this.hitChanceMod = 3;
            this.damage = 20;
        }
    }
    legacyPrototype(BasicMissile, ['constructor']);

    class MissileFB extends Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.range = 10;
            this.hitChanceMod = 0;
            this.damage = 10;
        }
    }
    legacyPrototype(MissileFB, ['constructor']);

    class MissileFY extends Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.range = 8;
            this.hitChanceMod = 0;
            this.damage = 6;
        }
    }
    legacyPrototype(MissileFY, ['constructor']);

    class LightBallisticTorpedo extends Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.range = 25;
            this.hitChanceMod = 0;
        }
    }
    legacyPrototype(LightBallisticTorpedo, ['constructor']);

    class LightIonTorpedo extends Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.range = 20;
            this.hitChanceMod = 0;
        }
    }
    legacyPrototype(LightIonTorpedo, ['constructor']);

    return { Ammo, BasicMissile, MissileFB, MissileFY, LightBallisticTorpedo, LightIonTorpedo };
}
