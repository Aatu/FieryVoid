// Port of client/model/weapon/customDevelopment.js (in-development custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import { valuesOf } from '../accessors';
import type { Ship } from '../ship';
import type { FireOrder } from '../../types/entries';
import type { ShipSystem } from '../shipSystem';
import { nullAsZero } from '../../serverNumbers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomDevelopmentClasses(target: Window) {
    class LaserArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LaserArray, ['constructor']);

    class PlasmaSiegeCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaSiegeCannon, ['constructor']);

    class ImpHeavyLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ImpHeavyLaser, ['constructor']);

    class DirectEMine extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DirectEMine, ['constructor']);

    class AncientMatterGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientMatterGun, ['constructor']);

    class AncientPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientPlasmaGun, ['constructor']);

    class AncientParticleGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientParticleGun, ['constructor']);

    class AncientParticleCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientParticleCannon, ['constructor']);

    class AncientAntimatter extends target.AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientAntimatter, ['constructor']);

    class AncientIonTorpedo extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientIonTorpedo, ['constructor']);

    class AncientBurstBeam extends target.Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientBurstBeam, ['constructor']);

    class AncientMolecularDisruptor extends target.Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientMolecularDisruptor, ['constructor']);

    class AncientShockCannon extends target.Electromagnetic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientShockCannon, ['constructor']);

    class AncientPlasmaArc extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientPlasmaArc, ['constructor']);

    class AncientParticleCutter extends target.Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AncientParticleCutter, ['constructor']);



    class NeutronBlaster extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            // guns is 2 for Mode 1, 1 for Modes 2/3 - this works the same regardless.
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            return this;
        }

        /* True once this blaster has been held unfired long enough for the given mode - Mode N
         * needs turnsloaded >= N (Mode 2 needs 2 turns of charge, Mode 3 needs 3). Hardcoded to
         * turnsloaded rather than reading a normalload property, since normalload isn't known to
         * be serialized to the client (mirrors how HypergravitonBlaster.js hardcodes its own
         * turnsloaded thresholds rather than reading normalload). */
        override isCharged(blastersNeeded: number) {
            return nullAsZero(this.turnsloaded) >= blastersNeeded;
        }

        /* True if this blaster AND enough other NeutronBlasters on the same ship are all charged
         * for the currently-selected mode - the client-side mirror of the server's readyToCombine
         * gate. For this weapon, the firing mode number IS the blasters-needed count (Mode 2 needs
         * 2, Mode 3 needs 3), so no separate lookup table is needed. Used to stop the player from
         * declaring an incomplete combine in the first place, rather than letting it commit and
         * auto-miss (which would still cost every blaster involved its charge). */
        readyToCombine(shooter: Ship) {
            let blastersNeeded = this.firingMode;
            if (blastersNeeded < 2) return true; //Mode 1 doesn't combine, nothing to gate
            if (!this.isCharged(blastersNeeded)) return false;
            let readyPartners = 0;
            for (const sys of valuesOf(shooter.systems)) {
                if (!sys || sys === this) continue;
                if (!(sys instanceof NeutronBlaster)) continue;
                if (sys.isCharged(blastersNeeded)) readyPartners++; // a NeutronBlaster (instanceof above)
            }
            return readyPartners >= (blastersNeeded - 1);
        }

        /* Only reached at all when canSplitShots is true for the current mode - which, per
         * $canSplitShotsArray, is Modes 2/3. Mode 1 goes through weaponManager.targetShip()'s
         * default (non-split) path instead, which already handles firing twice per turn fine. */
        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {
            if (!this.readyToCombine(shooter)) return []; //not enough blasters charged - don't commit to firing
            if (this.fireOrders.length >= this.guns) return []; //already declared (guns is 1 for every mode)

            legacyBareGlobal('weaponManager').removeFiringOrder(shooter, this); //replace any prior order (e.g. re-targeting) now that we know this declaration will succeed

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
            return [fire] as unknown as FireOrder[]; // TYPE-ODDITY: a client-built order literal, as GravityNet
        }

        override checkFinished() {
            return this.fireOrders.length >= this.guns;
        }
    }
    legacyPrototype(NeutronBlaster, ['constructor', 'initializationUpdate', 'isCharged', 'readyToCombine', 'doMultipleFireOrders', 'checkFinished']);




    class NeutronBlasterFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NeutronBlasterFtr, ['constructor']);

    class NeutronBeam extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NeutronBeam, ['constructor']);

    class NeutronCannon extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NeutronCannon, ['constructor']);

    class HvyNeutronCannon extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyNeutronCannon, ['constructor']);

    class PlasmaArray extends target.Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Plasma (legacy called one parent and inherited another)
        }
    }
    legacyPrototype(PlasmaArray, ['constructor']);

    class FusionBomb extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Torpedo (legacy called one parent and inherited another)
        }
    }
    legacyPrototype(FusionBomb, ['constructor']);

    class SeekerTorp extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Torpedo (legacy called one parent and inherited another)
        }
    }
    legacyPrototype(SeekerTorp, ['constructor']);

    class HvySeekerTorp extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Torpedo (legacy called one parent and inherited another)
        }
    }
    legacyPrototype(HvySeekerTorp, ['constructor']);

    class PlasmaBolt extends target.Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Plasma (legacy called one parent and inherited another)
        }
    }
    legacyPrototype(PlasmaBolt, ['constructor']);

    class LaserCannonLance extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Laser (legacy called one parent and inherited another)
        }
    }
    legacyPrototype(LaserCannonLance, ['constructor']);

    return { LaserArray, PlasmaSiegeCannon, ImpHeavyLaser, DirectEMine, AncientMatterGun, AncientPlasmaGun, AncientParticleGun, AncientParticleCannon, AncientAntimatter, AncientIonTorpedo, AncientBurstBeam, AncientMolecularDisruptor, AncientShockCannon, AncientPlasmaArc, AncientParticleCutter, NeutronBlaster, NeutronBlasterFtr, NeutronBeam, NeutronCannon, HvyNeutronCannon, PlasmaArray, FusionBomb, SeekerTorp, HvySeekerTorp, PlasmaBolt, LaserCannonLance };
}
