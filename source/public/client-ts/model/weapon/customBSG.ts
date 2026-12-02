import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/customBSG.js (BSG custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomBSGClasses(target: Window): Record<string, Any> {
    class BSGHypergun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGHypergun, ['constructor']);

    class BSGLtKineticEnergyWeapon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGLtKineticEnergyWeapon, ['constructor']);

    class BSGKineticEnergyWeapon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGKineticEnergyWeapon, ['constructor']);

    class BSGHvyKineticEnergyWeapon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGHvyKineticEnergyWeapon, ['constructor']);

    class BSGFlakBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGFlakBattery, ['constructor']);

    class BSGMainBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGMainBattery, ['constructor']);

    class BSGMedBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGMedBattery, ['constructor']);

    class FlakArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FlakArray, ['constructor']);

    class FlakArray2 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FlakArray2, ['constructor']);

    class SensorSpearFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SensorSpearFtr, ['constructor']);

    class SensorSpikeFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SensorSpikeFtr, ['constructor']);

    class CommJammerFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CommJammerFtr, ['constructor']);

    class BSGMedScattergun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGMedScattergun, ['constructor']);

    class BSGMarineAssault extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGMarineAssault, ['constructor']);

    class BSGCenturions extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGCenturions, ['constructor']);

    class BSGLtKineticEnergyWeaponVA extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGLtKineticEnergyWeaponVA, ['constructor']);

    class BSGHypergunVA extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGHypergunVA, ['constructor']);

    class LtGuidedMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtGuidedMissile, ['constructor']);

    class LtGuidedMissileS extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtGuidedMissileS, ['constructor']);

    class MedGuidedMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MedGuidedMissile, ['constructor']);

    class MedGuidedMissileS extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MedGuidedMissileS, ['constructor']);

    class HvyGuidedMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyGuidedMissile, ['constructor']);

    class HvyGuidedMissileS extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyGuidedMissileS, ['constructor']);

    class EMMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EMMissile, ['constructor']);

    return { BSGHypergun, BSGLtKineticEnergyWeapon, BSGKineticEnergyWeapon, BSGHvyKineticEnergyWeapon, BSGFlakBattery, BSGMainBattery, BSGMedBattery, FlakArray, FlakArray2, SensorSpearFtr, SensorSpikeFtr, CommJammerFtr, BSGMedScattergun, BSGMarineAssault, BSGCenturions, BSGLtKineticEnergyWeaponVA, BSGHypergunVA, LtGuidedMissile, LtGuidedMissileS, MedGuidedMissile, MedGuidedMissileS, HvyGuidedMissile, HvyGuidedMissileS, EMMissile };
}
