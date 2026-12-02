import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/customCW.js (custom CW weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomCWClasses(target: Window): Record<string, Any> {
    class CWHeavyTurbolaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWHeavyTurbolaser, ['constructor']);

    class CWTwinHeavyTurbolaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWTwinHeavyTurbolaser, ['constructor']);

    class CWQuadHeavyTurbolaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWQuadHeavyTurbolaser, ['constructor']);

    class CWTurbolaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWTurbolaser, ['constructor']);

    class CWTwinTurbolaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWTwinTurbolaser, ['constructor']);

    class CWQuadTurbolaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWQuadTurbolaser, ['constructor']);

    class CWLaserCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWLaserCannon, ['constructor']);

    class CWTwinLaserCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWTwinLaserCannon, ['constructor']);

    class CWQuadLaserCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWQuadLaserCannon, ['constructor']);

    class CWPointDefenseLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWPointDefenseLaser, ['constructor']);

    class CWConcussionMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWConcussionMissile, ['constructor']);

    class CWProtonTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWProtonTorpedo, ['constructor']);

    class CWIonCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWIonCannon, ['constructor']);

    class CWHeavyIonCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWHeavyIonCannon, ['constructor']);

    class CWLaserCannonsFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWLaserCannonsFtr, ['constructor']);

    /*var CWFtrConcussion = function CWFtrConcussion(json, ship) {
        Weapon.call(this, json, ship);
    };
    CWFtrConcussion.prototype = Object.create(Weapon.prototype);
    CWFtrConcussion.prototype.constructor = CWFtrConcussion; */

    class CWFighterTorpedoLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWFighterTorpedoLauncher, ['constructor']);

    class CWConcussionFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWConcussionFtr, ['constructor']);

    class CWFighterProtonLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWFighterProtonLauncher, ['constructor']);

    class CWProtonFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CWProtonFtr, ['constructor']);

    return { CWHeavyTurbolaser, CWTwinHeavyTurbolaser, CWQuadHeavyTurbolaser, CWTurbolaser, CWTwinTurbolaser, CWQuadTurbolaser, CWLaserCannon, CWTwinLaserCannon, CWQuadLaserCannon, CWPointDefenseLaser, CWConcussionMissile, CWProtonTorpedo, CWIonCannon, CWHeavyIonCannon, CWLaserCannonsFtr, CWFighterTorpedoLauncher, CWConcussionFtr, CWFighterProtonLauncher, CWProtonFtr };
}
