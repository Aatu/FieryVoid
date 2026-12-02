import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/customSW.js (Star Wars custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomSWClasses(target: Window): Record<string, Any> {

    class SWFighterLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWFighterLaser, ['constructor']);

    class SWFighterIon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWFighterIon, ['constructor']);

    class SWFtrProtonTorpedo extends target.Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            //this.range = 8;
            this.hitChanceMod = 0;
        }
    }
    legacyPrototype(SWFtrProtonTorpedo, ['constructor']);

    class SWFtrProtonTorpedoLauncher extends target.FighterMissileRack {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWFtrProtonTorpedoLauncher, ['constructor']);

    class SWFtrConcMissile extends target.Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            //this.range = 6;
            this.hitChanceMod = 0;
        }
    }
    legacyPrototype(SWFtrConcMissile, ['constructor']);

    class SWFtrConcMissileLauncher extends target.FighterMissileRack {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWFtrConcMissileLauncher, ['constructor']);

    class SWLightLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWLightLaser, ['constructor']);

    class SWMediumLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWMediumLaser, ['constructor']);

    class SWHeavyLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWHeavyLaser, ['constructor']);

    class SWLightTLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWLightTLaser, ['constructor']);

    class SWMediumTLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWMediumTLaser, ['constructor']);

    class SWHeavyTLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWHeavyTLaser, ['constructor']);

    class SWHeavyTLaserBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWHeavyTLaserBattery, ['constructor']);

    class SWLightLaserE extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWLightLaserE, ['constructor']);

    class SWMediumLaserE extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWMediumLaserE, ['constructor']);

    class SWHeavyLaserE extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWHeavyLaserE, ['constructor']);

    class SWLightTLaserE extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWLightTLaserE, ['constructor']);

    class SWMediumTLaserE extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWMediumTLaserE, ['constructor']);

    class SWHeavyTLaserE extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWHeavyTLaserE, ['constructor']);

    class SWMediumLaserAF extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWMediumLaserAF, ['constructor']);

    class SWLightIon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWLightIon, ['constructor']);

    class SWMediumIon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWMediumIon, ['constructor']);

    class SWHeavyIon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWHeavyIon, ['constructor']);

    class SWCapitalConcussion extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWCapitalConcussion, ['constructor']);

    class SWCapitalProton extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWCapitalProton, ['constructor']);

    class SWTractorBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWTractorBeam, ['constructor']);


    class SWAntifighterConcussion extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWAntifighterConcussion, ['constructor']);


    class SWFighterASLaserR extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWFighterASLaserR, ['constructor']);


    class SWFighterASLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SWFighterASLaser, ['constructor']);

    return { SWFighterLaser, SWFighterIon, SWFtrProtonTorpedo, SWFtrProtonTorpedoLauncher, SWFtrConcMissile, SWFtrConcMissileLauncher, SWLightLaser, SWMediumLaser, SWHeavyLaser, SWLightTLaser, SWMediumTLaser, SWHeavyTLaser, SWHeavyTLaserBattery, SWLightLaserE, SWMediumLaserE, SWHeavyLaserE, SWLightTLaserE, SWMediumTLaserE, SWHeavyTLaserE, SWMediumLaserAF, SWLightIon, SWMediumIon, SWHeavyIon, SWCapitalConcussion, SWCapitalProton, SWTractorBeam, SWAntifighterConcussion, SWFighterASLaserR, SWFighterASLaser };
}
