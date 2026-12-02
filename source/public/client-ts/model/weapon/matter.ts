import type { WeaponData } from '../../types/system';
import { valuesOf } from '../accessors';
import { legacyPrototype } from '../../legacyCompat';
import type { Ship } from '../ship';
// Port of client/model/weapon/matter.js (matter weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createMatterClasses(target: Window): Record<string, Any> {

    class Matter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Matter, ['constructor']);

    class MatterCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MatterCannon, ['constructor']);

    class HeavyRailGun extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyRailGun, ['constructor']);

    class RailGun extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(RailGun, ['constructor']);

    class LightRailGun extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightRailGun, ['constructor']);

    class MassDriver extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MassDriver, ['constructor']);

    class GaussCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GaussCannon, ['constructor']);

    class HeavyGaussCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyGaussCannon, ['constructor']);

    class RapidGatling extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(RapidGatling, ['constructor']);

    class PairedGatlingGun extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PairedGatlingGun, ['constructor']);

    class LtGatlingGun extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtGatlingGun, ['constructor']);

    class MatterGun extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MatterGun, ['constructor']);

    class GromeFlakCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GromeFlakCannon, ['constructor']);

    class SlugCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SlugCannon, ['constructor']);

    class SingleSlugCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SingleSlugCannon, ['constructor']);

    class UnreliableMatterCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UnreliableMatterCannon, ['constructor']);

    class UltraMatterCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UltraMatterCannon, ['constructor']);

    class SniperCannon extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SniperCannon, ['constructor']);

    class GlancingRam extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GlancingRam, ['constructor']);

    class WarriorRam extends Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(WarriorRam, ['constructor']);

    // GTS_Triad
    class MatterBolt extends Matter {
        declare outputDisplay: string | number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            delete this.data["Turns arming"];
            this.outputDisplay = "1/1";
            for (const ship of Object.values(window.gamedata.ships || [])) {
                if (!ship || !ship.systems) continue;
                for (const fighter of valuesOf(ship.systems)) {
                    if (!fighter || !fighter.systems) continue;
                    for (const system of valuesOf(fighter.systems)) {
                        if (system === (this as Any)) {
                            let alive = 0;
                            for (const f of valuesOf(ship.systems)) {
                                if (f && !window.shipManager.systems.isDestroyed(ship, f)) {
                                    alive++;
                                }
                            }
                            ship.offensivebonus = alive;
                            return this;
                        }
                    }
                }
            }
            return this;
        }
    }
    legacyPrototype(MatterBolt, ['constructor', 'initializationUpdate']);

    return { Matter, MatterCannon, HeavyRailGun, RailGun, LightRailGun, MassDriver, GaussCannon, HeavyGaussCannon, RapidGatling, PairedGatlingGun, LtGatlingGun, MatterGun, GromeFlakCannon, SlugCannon, SingleSlugCannon, UnreliableMatterCannon, UltraMatterCannon, SniperCannon, GlancingRam, WarriorRam, MatterBolt };
}
