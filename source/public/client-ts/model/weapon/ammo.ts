import type { Ship } from '../ship';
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

    const Ammo: Any = function Ammo(this: Any, json: Any, ship: Ship) {
        this.range = 0;
        this.hitChanceMod = 0;
        this.damage = 0;

        window.Weapon.call(this, json, ship);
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

    const BasicMissile: Any = function BasicMissile(this: Any) {
        Ammo.call(this);
        this.range = 20;
        this.hitChanceMod = 3;
        this.damage = 20;
    };
    BasicMissile.prototype = Object.create(Ammo.prototype);
    BasicMissile.prototype.constructor = BasicMissile;

    const MissileFB: Any = function MissileFB(this: Any, json: Any, ship: Ship) {
        Ammo.call(this, json, ship);
        this.range = 10;
        this.hitChanceMod = 0;
        this.damage = 10;
    };
    MissileFB.prototype = Object.create(Ammo.prototype);
    MissileFB.prototype.constructor = MissileFB;

    const MissileFY: Any = function MissileFY(this: Any, json: Any, ship: Ship) {
        Ammo.call(this, json, ship);
        this.range = 8;
        this.hitChanceMod = 0;
        this.damage = 6;
    };
    MissileFY.prototype = Object.create(Ammo.prototype);
    MissileFY.prototype.constructor = MissileFY;

    const LightBallisticTorpedo: Any = function LightBallisticTorpedo(this: Any, json: Any, ship: Ship) {
        Ammo.call(this, json, ship);
        this.range = 25;
        this.hitChanceMod = 0;
    };
    LightBallisticTorpedo.prototype = Object.create(Ammo.prototype);
    LightBallisticTorpedo.prototype.constructor = LightBallisticTorpedo;

    const LightIonTorpedo: Any = function LightIonTorpedo(this: Any, json: Any, ship: Ship) {
        Ammo.call(this, json, ship);
        this.range = 20;
        this.hitChanceMod = 0;
    };
    LightIonTorpedo.prototype = Object.create(Ammo.prototype);
    LightIonTorpedo.prototype.constructor = LightIonTorpedo;

    return { Ammo, BasicMissile, MissileFB, MissileFY, LightBallisticTorpedo, LightIonTorpedo };
}
