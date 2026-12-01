import type { Ship } from '../ship';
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

    const Electromagnetic: Any = function Electromagnetic(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Electromagnetic.prototype = Object.create(target.Weapon.prototype);
    Electromagnetic.prototype.constructor = Electromagnetic;

    const BurstBeam: Any = function BurstBeam(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    BurstBeam.prototype = Object.create(Electromagnetic.prototype);
    BurstBeam.prototype.constructor = BurstBeam;

    const ShockCannon: Any = function ShockCannon(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    ShockCannon.prototype = Object.create(Electromagnetic.prototype);
    ShockCannon.prototype.constructor = ShockCannon;

    const ElectroPulseGun: Any = function ElectroPulseGun(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    ElectroPulseGun.prototype = Object.create(Electromagnetic.prototype);
    ElectroPulseGun.prototype.constructor = ElectroPulseGun;

    const DualBurstBeam: Any = function DualBurstBeam(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    DualBurstBeam.prototype = Object.create(Electromagnetic.prototype);
    DualBurstBeam.prototype.constructor = DualBurstBeam;

    const MediumBurstBeam: Any = function MediumBurstBeam(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    MediumBurstBeam.prototype = Object.create(Electromagnetic.prototype);
    MediumBurstBeam.prototype.constructor = MediumBurstBeam;

    const HeavyBurstBeam: Any = function HeavyBurstBeam(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    HeavyBurstBeam.prototype = Object.create(Electromagnetic.prototype);
    HeavyBurstBeam.prototype.constructor = HeavyBurstBeam;

    const BurstPulseCannon: Any = function BurstPulseCannon(this: Any, json: Any, ship: Ship) {
        window.Pulse.call(this, json, ship);
    };
    BurstPulseCannon.prototype = Object.create(target.Pulse.prototype);
    BurstPulseCannon.prototype.constructor = BurstPulseCannon;

    const StunBeam: Any = function StunBeam(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    StunBeam.prototype = Object.create(Electromagnetic.prototype);
    StunBeam.prototype.constructor = StunBeam;

    const VortexDisruptor: Any = function VortexDisruptor(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    VortexDisruptor.prototype = Object.create(Electromagnetic.prototype);
    VortexDisruptor.prototype.constructor = VortexDisruptor;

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

    const NeutronBurst: Any = function NeutronBurst(this: Any, json: Any, ship: Ship) {
        Electromagnetic.call(this, json, ship);
    };
    NeutronBurst.prototype = Object.create(Electromagnetic.prototype);
    NeutronBurst.prototype.constructor = NeutronBurst;

    return { Electromagnetic, BurstBeam, ShockCannon, ElectroPulseGun, DualBurstBeam, MediumBurstBeam, HeavyBurstBeam, BurstPulseCannon, StunBeam, VortexDisruptor, NeutronBurst };
}
