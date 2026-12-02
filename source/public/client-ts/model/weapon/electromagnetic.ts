import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/electromagnetic.js (electromagnetic weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createElectromagneticClasses(target: Window): Record<string, Any> {

    class Electromagnetic extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Electromagnetic, ['constructor']);

    class BurstBeam extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BurstBeam, ['constructor']);

    class ShockCannon extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ShockCannon, ['constructor']);

    class ElectroPulseGun extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ElectroPulseGun, ['constructor']);

    class DualBurstBeam extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DualBurstBeam, ['constructor']);

    class MediumBurstBeam extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MediumBurstBeam, ['constructor']);

    class HeavyBurstBeam extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyBurstBeam, ['constructor']);

    class BurstPulseCannon extends target.Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BurstPulseCannon, ['constructor']);

    class StunBeam extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(StunBeam, ['constructor']);

    class VortexDisruptor extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(VortexDisruptor, ['constructor']);

    /* =============================================================================
     * NeutronBurst
     *
     * Primordial Electromagnetic raking weapon.
     * Damage: 4d10+8. Range penalty: -5% per 2 hexes. Not interceptable.
     * Fire control: +2/+5/+5.
     *
     * Special effects (handled PHP-side):
     *   - Structure hit: -2 power output for one turn
     *   - Capacitor hit: -2 stored power, no critical
     *   - Powered system hit: ForcedOfflineOneTurn, manual reactivation required
     *   - Non-powered system hit: +5 to critical roll
     *   - Fighter hit: forced dropout; superheavy: dropout roll
     *   - Shadow Association: all effects apply even if damage fully absorbed
     *   - Unaffected by advanced armor and EM resistance (Primordial tier)
     * =========================================================================== */

    class NeutronBurst extends Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NeutronBurst, ['constructor']);

    return { Electromagnetic, BurstBeam, ShockCannon, ElectroPulseGun, DualBurstBeam, MediumBurstBeam, HeavyBurstBeam, BurstPulseCannon, StunBeam, VortexDisruptor, NeutronBurst };
}
