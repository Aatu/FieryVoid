import type { Ship } from '../ship';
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

    const Ion: Any = function Ion(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Ion.prototype = Object.create(target.Weapon.prototype);
    Ion.prototype.constructor = Ion;

    const IonBolt: Any = function IonBolt(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    IonBolt.prototype = Object.create(Ion.prototype);
    IonBolt.prototype.constructor = IonBolt;

    const IonCannon: Any = function IonCannon(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    IonCannon.prototype = Object.create(Ion.prototype);
    IonCannon.prototype.constructor = IonCannon;

    const ImprovedIonCannon: Any = function ImprovedIonCannon(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    ImprovedIonCannon.prototype = Object.create(Ion.prototype);
    ImprovedIonCannon.prototype.constructor = ImprovedIonCannon;

    const Ionizer: Any = function Ionizer(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    Ionizer.prototype = Object.create(Ion.prototype);
    Ionizer.prototype.constructor = Ionizer;

    const IonizerHvy: Any = function IonizerHvy(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    IonizerHvy.prototype = Object.create(Ion.prototype);
    IonizerHvy.prototype.constructor = IonizerHvy;

    const DualIonBolter: Any = function DualIonBolter(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    DualIonBolter.prototype = Object.create(Ion.prototype);
    DualIonBolter.prototype.constructor = DualIonBolter;

    const IonicLaser: Any = function IonicLaser(this: Any, json: Any, ship: Ship) {
        Ion.call(this, json, ship);
    };
    IonicLaser.prototype = Object.create(Ion.prototype);
    IonicLaser.prototype.constructor = IonicLaser;

    return { Ion, IonBolt, IonCannon, ImprovedIonCannon, Ionizer, IonizerHvy, DualIonBolter, IonicLaser };
}
