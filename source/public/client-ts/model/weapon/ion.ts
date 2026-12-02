import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/ion.js (ion weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createIonClasses(target: Window): Record<string, Any> {

    class Ion extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Ion, ['constructor']);

    class IonBolt extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(IonBolt, ['constructor']);

    class IonCannon extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(IonCannon, ['constructor']);

    class ImprovedIonCannon extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ImprovedIonCannon, ['constructor']);

    class Ionizer extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Ionizer, ['constructor']);

    class IonizerHvy extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(IonizerHvy, ['constructor']);

    class DualIonBolter extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DualIonBolter, ['constructor']);

    class IonicLaser extends Ion {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(IonicLaser, ['constructor']);

    return { Ion, IonBolt, IonCannon, ImprovedIonCannon, Ionizer, IonizerHvy, DualIonBolter, IonicLaser };
}
