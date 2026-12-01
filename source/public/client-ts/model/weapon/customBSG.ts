import type { Ship } from '../ship';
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
    const BSGHypergun: Any = function BSGHypergun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGHypergun.prototype = Object.create(target.Weapon.prototype);
    BSGHypergun.prototype.constructor = BSGHypergun;

    const BSGLtKineticEnergyWeapon: Any = function BSGLtKineticEnergyWeapon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGLtKineticEnergyWeapon.prototype = Object.create(target.Weapon.prototype);
    BSGLtKineticEnergyWeapon.prototype.constructor = BSGLtKineticEnergyWeapon;

    const BSGKineticEnergyWeapon: Any = function BSGKineticEnergyWeapon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGKineticEnergyWeapon.prototype = Object.create(target.Weapon.prototype);
    BSGKineticEnergyWeapon.prototype.constructor = BSGKineticEnergyWeapon;

    const BSGHvyKineticEnergyWeapon: Any = function BSGHvyKineticEnergyWeapon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGHvyKineticEnergyWeapon.prototype = Object.create(target.Weapon.prototype);
    BSGHvyKineticEnergyWeapon.prototype.constructor = BSGHvyKineticEnergyWeapon;

    const BSGFlakBattery: Any = function BSGFlakBattery(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGFlakBattery.prototype = Object.create(target.Weapon.prototype);
    BSGFlakBattery.prototype.constructor = BSGFlakBattery;

    const BSGMainBattery: Any = function BSGMainBattery(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGMainBattery.prototype = Object.create(target.Weapon.prototype);
    BSGMainBattery.prototype.constructor = BSGMainBattery;

    const BSGMedBattery: Any = function BSGMedBattery(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGMedBattery.prototype = Object.create(target.Weapon.prototype);
    BSGMedBattery.prototype.constructor = BSGMedBattery;

    const FlakArray: Any = function FlakArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    FlakArray.prototype = Object.create(target.Weapon.prototype);
    FlakArray.prototype.constructor = FlakArray;

    const FlakArray2: Any = function FlakArray2(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    FlakArray2.prototype = Object.create(target.Weapon.prototype);
    FlakArray2.prototype.constructor = FlakArray2;

    const SensorSpearFtr: Any = function SensorSpearFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SensorSpearFtr.prototype = Object.create(target.Weapon.prototype);
    SensorSpearFtr.prototype.constructor = SensorSpearFtr;

    const SensorSpikeFtr: Any = function SensorSpikeFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SensorSpikeFtr.prototype = Object.create(target.Weapon.prototype);
    SensorSpikeFtr.prototype.constructor = SensorSpikeFtr;

    const CommJammerFtr: Any = function CommJammerFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CommJammerFtr.prototype = Object.create(target.Weapon.prototype);
    CommJammerFtr.prototype.constructor = CommJammerFtr;

    const BSGMedScattergun: Any = function BSGMedScattergun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGMedScattergun.prototype = Object.create(target.Weapon.prototype);
    BSGMedScattergun.prototype.constructor = BSGMedScattergun;

    const BSGMarineAssault: Any = function BSGMarineAssault(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGMarineAssault.prototype = Object.create(target.Weapon.prototype);
    BSGMarineAssault.prototype.constructor = BSGMarineAssault;

    const BSGCenturions: Any = function BSGCenturions(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGCenturions.prototype = Object.create(target.Weapon.prototype);
    BSGCenturions.prototype.constructor = BSGCenturions;

    const BSGLtKineticEnergyWeaponVA: Any = function BSGLtKineticEnergyWeaponVA(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGLtKineticEnergyWeaponVA.prototype = Object.create(target.Weapon.prototype);
    BSGLtKineticEnergyWeaponVA.prototype.constructor = BSGLtKineticEnergyWeaponVA;

    const BSGHypergunVA: Any = function BSGHypergunVA(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BSGHypergunVA.prototype = Object.create(target.Weapon.prototype);
    BSGHypergunVA.prototype.constructor = BSGHypergunVA;

    const LtGuidedMissile: Any = function LtGuidedMissile(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LtGuidedMissile.prototype = Object.create(target.Weapon.prototype);
    LtGuidedMissile.prototype.constructor = LtGuidedMissile;

    const LtGuidedMissileS: Any = function LtGuidedMissileS(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LtGuidedMissileS.prototype = Object.create(target.Weapon.prototype);
    LtGuidedMissileS.prototype.constructor = LtGuidedMissileS;

    const MedGuidedMissile: Any = function MedGuidedMissile(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MedGuidedMissile.prototype = Object.create(target.Weapon.prototype);
    MedGuidedMissile.prototype.constructor = MedGuidedMissile;

    const MedGuidedMissileS: Any = function MedGuidedMissileS(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MedGuidedMissileS.prototype = Object.create(target.Weapon.prototype);
    MedGuidedMissileS.prototype.constructor = MedGuidedMissileS;

    const HvyGuidedMissile: Any = function HvyGuidedMissile(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    HvyGuidedMissile.prototype = Object.create(target.Weapon.prototype);
    HvyGuidedMissile.prototype.constructor = HvyGuidedMissile;

    const HvyGuidedMissileS: Any = function HvyGuidedMissileS(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    HvyGuidedMissileS.prototype = Object.create(target.Weapon.prototype);
    HvyGuidedMissileS.prototype.constructor = HvyGuidedMissileS;

    const EMMissile: Any = function EMMissile(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EMMissile.prototype = Object.create(target.Weapon.prototype);
    EMMissile.prototype.constructor = EMMissile;

    return { BSGHypergun, BSGLtKineticEnergyWeapon, BSGKineticEnergyWeapon, BSGHvyKineticEnergyWeapon, BSGFlakBattery, BSGMainBattery, BSGMedBattery, FlakArray, FlakArray2, SensorSpearFtr, SensorSpikeFtr, CommJammerFtr, BSGMedScattergun, BSGMarineAssault, BSGCenturions, BSGLtKineticEnergyWeaponVA, BSGHypergunVA, LtGuidedMissile, LtGuidedMissileS, MedGuidedMissile, MedGuidedMissileS, HvyGuidedMissile, HvyGuidedMissileS, EMMissile };
}
