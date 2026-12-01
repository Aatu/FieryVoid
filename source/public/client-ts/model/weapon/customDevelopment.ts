// Port of client/model/weapon/customDevelopment.js (in-development custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import { legacyBareGlobal } from '../../legacyCompat';
import { valuesOf } from '../accessors';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomDevelopmentClasses(target: Window): Record<string, Any> {
    const LaserArray: Any = function  LaserArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LaserArray.prototype = Object.create(target.Weapon.prototype);
    LaserArray.prototype.constructor =  LaserArray;

    const PlasmaSiegeCannon: Any = function  PlasmaSiegeCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    PlasmaSiegeCannon.prototype = Object.create(target.Weapon.prototype);
    PlasmaSiegeCannon.prototype.constructor =  PlasmaSiegeCannon;

    const ImpHeavyLaser: Any = function  ImpHeavyLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    ImpHeavyLaser.prototype = Object.create(target.Weapon.prototype);
    ImpHeavyLaser.prototype.constructor =  ImpHeavyLaser;

    const DirectEMine: Any = function  DirectEMine(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    DirectEMine.prototype = Object.create(target.Weapon.prototype);
    DirectEMine.prototype.constructor =  DirectEMine;

    const AncientMatterGun: Any = function  AncientMatterGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AncientMatterGun.prototype = Object.create(target.Weapon.prototype);
    AncientMatterGun.prototype.constructor =  AncientMatterGun;

    const AncientPlasmaGun: Any = function  AncientPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AncientPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    AncientPlasmaGun.prototype.constructor =  AncientPlasmaGun;

    const AncientParticleGun: Any = function  AncientParticleGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AncientParticleGun.prototype = Object.create(target.Weapon.prototype);
    AncientParticleGun.prototype.constructor =  AncientParticleGun;

    const AncientParticleCannon: Any = function  AncientParticleCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AncientParticleCannon.prototype = Object.create(target.Weapon.prototype);
    AncientParticleCannon.prototype.constructor =  AncientParticleCannon;

    const AncientAntimatter: Any = function AncientAntimatter(this: Any, json: Any, ship: Ship) {
        window.AntimatterWeapon.call(this, json, ship);
    };
    AncientAntimatter.prototype = Object.create(target.AntimatterWeapon.prototype);
    AncientAntimatter.prototype.constructor = AncientAntimatter;

    const AncientIonTorpedo: Any = function AncientIonTorpedo(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    AncientIonTorpedo.prototype = Object.create(target.Torpedo.prototype);
    AncientIonTorpedo.prototype.constructor = AncientIonTorpedo;

    const AncientBurstBeam: Any = function AncientBurstBeam(this: Any, json: Any, ship: Ship) {
        window.Electromagnetic.call(this, json, ship);
    };
    AncientBurstBeam.prototype = Object.create(target.Electromagnetic.prototype);
    AncientBurstBeam.prototype.constructor = AncientBurstBeam;

    const AncientMolecularDisruptor: Any = function AncientMolecularDisruptor(this: Any, json: Any, ship: Ship) {
        window.Molecular.call(this, json, ship);
    };
    AncientMolecularDisruptor.prototype = Object.create(target.Molecular.prototype);
    AncientMolecularDisruptor.prototype.constructor = AncientMolecularDisruptor;

    const AncientShockCannon: Any = function AncientShockCannon(this: Any, json: Any, ship: Ship) {
        window.Electromagnetic.call(this, json, ship);
    };
    AncientShockCannon.prototype = Object.create(target.Electromagnetic.prototype);
    AncientShockCannon.prototype.constructor = AncientShockCannon;

    const AncientPlasmaArc: Any = function  AncientPlasmaArc(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AncientPlasmaArc.prototype = Object.create(target.Weapon.prototype);
    AncientPlasmaArc.prototype.constructor =  AncientPlasmaArc;

    const AncientParticleCutter: Any = function AncientParticleCutter(this: Any, json: Any, ship: Ship) {
        window.Particle.call(this, json, ship);
    };
    AncientParticleCutter.prototype = Object.create(target.Particle.prototype);
    AncientParticleCutter.prototype.constructor = AncientParticleCutter;



    const NeutronBlaster: Any = function NeutronBlaster(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NeutronBlaster.prototype = Object.create(target.Weapon.prototype);
    NeutronBlaster.prototype.constructor = NeutronBlaster;
    NeutronBlaster.prototype.initializationUpdate = function () {
        // guns is 2 for Mode 1, 1 for Modes 2/3 - this works the same regardless.
        this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        return this;
    };
    /* True once this blaster has been held unfired long enough for the given mode - Mode N
     * needs turnsloaded >= N (Mode 2 needs 2 turns of charge, Mode 3 needs 3). Hardcoded to
     * turnsloaded rather than reading a normalload property, since normalload isn't known to
     * be serialized to the client (mirrors how HypergravitonBlaster.js hardcodes its own
     * turnsloaded thresholds rather than reading normalload). */
    NeutronBlaster.prototype.isCharged = function (blastersNeeded: Any) {
        return this.turnsloaded >= blastersNeeded;
    };
    /* True if this blaster AND enough other NeutronBlasters on the same ship are all charged
     * for the currently-selected mode - the client-side mirror of the server's readyToCombine
     * gate. For this weapon, the firing mode number IS the blasters-needed count (Mode 2 needs
     * 2, Mode 3 needs 3), so no separate lookup table is needed. Used to stop the player from
     * declaring an incomplete combine in the first place, rather than letting it commit and
     * auto-miss (which would still cost every blaster involved its charge). */
    NeutronBlaster.prototype.readyToCombine = function (shooter: Ship) {
        let blastersNeeded = this.firingMode;
        if (blastersNeeded < 2) return true; //Mode 1 doesn't combine, nothing to gate
        if (!this.isCharged(blastersNeeded)) return false;
        let readyPartners = 0;
        for (const sys of valuesOf(shooter.systems)) {
            if (!sys || sys === this) continue;
            if (!(sys instanceof NeutronBlaster)) continue;
            if ((sys as Any).isCharged(blastersNeeded)) readyPartners++; // a NeutronBlaster (instanceof above)
        }
        return readyPartners >= (blastersNeeded - 1);
    };
    /* Only reached at all when canSplitShots is true for the current mode - which, per
     * $canSplitShotsArray, is Modes 2/3. Mode 1 goes through weaponManager.targetShip()'s
     * default (non-split) path instead, which already handles firing twice per turn fine. */
    NeutronBlaster.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {
        if (!this.readyToCombine(shooter)) return []; //not enough blasters charged - don't commit to firing
        if (this.fireOrders.length >= this.guns) return []; //already declared (guns is 1 for every mode)

        (legacyBareGlobal('weaponManager') as Any).removeFiringOrder(shooter, this); //replace any prior order (e.g. re-targeting) now that we know this declaration will succeed

        let calledid = -1; //Raking, cannot called shot.
        let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
        if (chance < 1) return [];

        let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
        let fire = {
            id: fireid,
            type: 'normal',
            shooterid: shooter.id,
            targetid: target.id,
            weaponid: this.id,
            calledid: calledid,
            turn: window.gamedata.turn,
            firingMode: this.firingMode,
            shots: 1,
            x: "null",
            y: "null",
            damageclass: 'Sweeping',
            chance: chance,
            hitmod: 0
        };
        return [fire];
    };
    NeutronBlaster.prototype.checkFinished = function () {
        return this.fireOrders.length >= this.guns;
    };




    const NeutronBlasterFtr: Any = function NeutronBlasterFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NeutronBlasterFtr.prototype = Object.create(target.Weapon.prototype);
    NeutronBlasterFtr.prototype.constructor = NeutronBlasterFtr;

    const NeutronBeam: Any = function NeutronBeam(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    NeutronBeam.prototype = Object.create(target.Laser.prototype);
    NeutronBeam.prototype.constructor = NeutronBeam;

    const NeutronCannon: Any = function NeutronCannon(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    NeutronCannon.prototype = Object.create(target.Laser.prototype);
    NeutronCannon.prototype.constructor = NeutronCannon;

    const HvyNeutronCannon: Any = function HvyNeutronCannon(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    HvyNeutronCannon.prototype = Object.create(target.Laser.prototype);
    HvyNeutronCannon.prototype.constructor = HvyNeutronCannon;

    const PlasmaArray: Any = function PlasmaArray(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    PlasmaArray.prototype = Object.create(target.Laser.prototype);
    PlasmaArray.prototype.constructor = PlasmaArray;

    const FusionBomb: Any = function  FusionBomb(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    FusionBomb.prototype = Object.create(target.Weapon.prototype);
    FusionBomb.prototype.constructor =  FusionBomb;

    const SeekerTorp: Any = function  SeekerTorp(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    SeekerTorp.prototype = Object.create(target.Weapon.prototype);
    SeekerTorp.prototype.constructor =  SeekerTorp;

    const HvySeekerTorp: Any = function  HvySeekerTorp(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    HvySeekerTorp.prototype = Object.create(target.Weapon.prototype);
    HvySeekerTorp.prototype.constructor =  HvySeekerTorp;

    const PlasmaBolt: Any = function PlasmaBolt(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    PlasmaBolt.prototype = Object.create(target.Laser.prototype);
    PlasmaBolt.prototype.constructor = PlasmaBolt;

    const LaserCannonLance: Any = function  LaserCannonLance(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    LaserCannonLance.prototype = Object.create(target.Weapon.prototype);
    LaserCannonLance.prototype.constructor =  LaserCannonLance;

    return { LaserArray, PlasmaSiegeCannon, ImpHeavyLaser, DirectEMine, AncientMatterGun, AncientPlasmaGun, AncientParticleGun, AncientParticleCannon, AncientAntimatter, AncientIonTorpedo, AncientBurstBeam, AncientMolecularDisruptor, AncientShockCannon, AncientPlasmaArc, AncientParticleCutter, NeutronBlaster, NeutronBlasterFtr, NeutronBeam, NeutronCannon, HvyNeutronCannon, PlasmaArray, FusionBomb, SeekerTorp, HvySeekerTorp, PlasmaBolt, LaserCannonLance };
}
