import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/customNexus.js (Nexus custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
export function createCustomNexusClasses(target: Window) {
    class NexusKineticBoxLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusKineticBoxLauncher, ['constructor']);

    class NexusRangedKineticBoxLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRangedKineticBoxLauncher, ['constructor']);

    class NexusAdvKineticBoxLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAdvKineticBoxLauncher, ['constructor']);


    class NexusChaffLauncherOrig extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusChaffLauncherOrig, ['constructor']);

    class NexusChaffLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusChaffLauncher, ['constructor']);

    class NexusLightDefenseGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightDefenseGun, ['constructor']);

    class NexusParticleProjectorFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleProjectorFtr, ['constructor']);

    class NexusParticleProjectorLight extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleProjectorLight, ['constructor']);

    class NexusParticleProjectorHeavy extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleProjectorHeavy, ['constructor']);

    class NexusParticleAgitator extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleAgitator, ['constructor']);

    class NexusProjectorArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusProjectorArray, ['constructor']);

    class NexusLightProjectorArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightProjectorArray, ['constructor']);

    class NexusParticleBolter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // legacy calls Particle here (same constructor, classParents.test.ts)
        }
    }
    legacyPrototype(NexusParticleBolter, ['constructor']);

    class NexusGasGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusGasGun, ['constructor']);

    class NexusCIDS extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusCIDS, ['constructor']);

    class NexusRCIDS extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRCIDS, ['constructor']);

    class NexusACIDS extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusACIDS, ['constructor']);

    class NexusAutocannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAutocannon, ['constructor']);

    class NexusAutocannonFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAutocannonFtr, ['constructor']);

    class NexusDualParticleBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDualParticleBeam, ['constructor']);

    class NexusCoilgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusCoilgun, ['constructor']);

    class NexusHeavyCoilgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyCoilgun, ['constructor']);

    class NexusDualSlugCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDualSlugCannon, ['constructor']);

    class NexusAssaultCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAssaultCannon, ['constructor']);

    class NexusAssaultCannonBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAssaultCannonBattery, ['constructor']);

    class NexusHeavyAssaultCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyAssaultCannon, ['constructor']);

    class NexusHeavyAssaultCannonBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyAssaultCannonBattery, ['constructor']);

    class NexusDualXRayLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDualXRayLaser, ['constructor']);

    class NexusFletchletteGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusFletchletteGun, ['constructor']);

    class NexusHeavyChemicalLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyChemicalLaser, ['constructor']);

    class NexusHeavyFletchletteGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyFletchletteGun, ['constructor']);

    class NexusHeavyLaserCutter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyLaserCutter, ['constructor']);

    class NexusHeavyParticleArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyParticleArray, ['constructor']);

    class NexusHeavyPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyPlasmaGun, ['constructor']);

    class NexusHeavyXRayLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyXRayLaser, ['constructor']);

    class NexusImpactor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusImpactor, ['constructor']);

    class NexusImprovedParticleBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusImprovedParticleBeam, ['constructor']);

    class NexusInterceptLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusInterceptLaser, ['constructor']);

    class NexusIonBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusIonBeam, ['constructor']);

    class NexusLargeRocket extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLargeRocket, ['constructor']);

    class NexusLightAssaultCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightAssaultCannon, ['constructor']);

    class NexusMedAssaultCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMedAssaultCannon, ['constructor']);

    class NexusLightAssaultCannonBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightAssaultCannonBattery, ['constructor']);

    class NexusLightChemicalLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightChemicalLaser, ['constructor']);

    class NexusLightCoilgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightCoilgun, ['constructor']);

    class NexusLightGasGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightGasGun, ['constructor']);

    class NexusLightGasGunFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightGasGunFtr, ['constructor']);

    class NexusLightGaussCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightGaussCannon, ['constructor']);

    class NexusLightLaserCutter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightLaserCutter, ['constructor']);

    class NexusLightMatterGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightMatterGun, ['constructor']);

    class NexusLightParticleArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightParticleArray, ['constructor']);

    class NexusLightPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightPlasmaGun, ['constructor']);

    class NexusXRayLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusXRayLaser, ['constructor']);

    class NexusLightXRayLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightXRayLaser, ['constructor']);

    class NexusMatterGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMatterGun, ['constructor']);

    class NexusMediumAttackLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMediumAttackLaser, ['constructor']);

    class NexusLightAttackLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightAttackLaser, ['constructor']);

    class NexusMediumChemicalLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMediumChemicalLaser, ['constructor']);

    class NexusMedChemicalLaserFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMedChemicalLaserFtr, ['constructor']);

    class NexusMediumPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMediumPlasmaGun, ['constructor']);

    class NexusMicroCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMicroCannon, ['constructor']);

    class NexusMinigun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMinigun, ['constructor']);

    class NexusMinigunFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMinigunFtr, ['constructor']);

    class NexusMiniRocket extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMiniRocket, ['constructor']);

    class NexusParticleArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleArray, ['constructor']);

    class NexusParticleBolt extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleBolt, ['constructor']);

    class NexusPlasmaBombRack extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusPlasmaBombRack, ['constructor']);

    class NexusPointDefenseLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusPointDefenseLaser, ['constructor']);

    class NexusShatterGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusShatterGun, ['constructor']);

    class NexusShatterGunFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusShatterGunFtr, ['constructor']);

    class NexusSpiker extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusSpiker, ['constructor']);

    class NexusStandardRocket extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusStandardRocket, ['constructor']);

    class NexusTwinBolt extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusTwinBolt, ['constructor']);

    class NexusTwinParticleBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusTwinParticleBeam, ['constructor']);

    class NexusTwinXRayLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusTwinXRayLaser, ['constructor']);

    class NexusUltralightRailgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusUltralightRailgun, ['constructor']);

    class NexusDartInterceptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDartInterceptor, ['constructor']);

    class NexusStableDart extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusStableDart, ['constructor']);

    class NexusStreakInterceptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusStreakInterceptor, ['constructor']);

    class NexusStableStreak extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusStableStreak, ['constructor']);

    class NexusGatlingParticleArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusGatlingParticleArray, ['constructor']);

    class NexusLightBurstBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightBurstBeam, ['constructor']);

    class NexusEarlyRocket extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusEarlyRocket, ['constructor']);

    class NexusSmallEarlyRocket extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusSmallEarlyRocket, ['constructor']);

    class NexusLargeEarlyRocket extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLargeEarlyRocket, ['constructor']);

    class NexusSwarmTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusSwarmTorpedo, ['constructor']);

    class NexusRangedSwarmTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRangedSwarmTorpedo, ['constructor']);

    class NexusHeavySwarmTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavySwarmTorpedo, ['constructor']);

    class NexusInterceptorArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusInterceptorArray, ['constructor']);

    class NexusDualInterceptLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDualInterceptLaser, ['constructor']);

    class NexusLargeDefenseLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLargeDefenseLaser, ['constructor']);

    class NexusAutocannonDefender extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAutocannonDefender, ['constructor']);

    class NexusLightChargeCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightChargeCannon, ['constructor']);

    class NexusChargeCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusChargeCannon, ['constructor']);

    class NexusProtector extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusProtector, ['constructor']);

    class NexusHeavyPlasmaCharge extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) {
            let distancePenalized = Math.max(0,distance - 12); //ignore first 12 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }
    }
    legacyPrototype(NexusHeavyPlasmaCharge, ['constructor', 'calculateSpecialRangePenalty']);

    class LightGatlingGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightGatlingGun, ['constructor']);

    class NexusFighterArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusFighterArray, ['constructor']);

    class NexusMauler extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMauler, ['constructor']);

    class AmmoMag extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMag, ['constructor']);

    class NexusLightMagGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightMagGun, ['constructor']);




    class NexusHeavyChargedPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '6 - 24';
                    this.data["Boostlevel"] = '0';
                    break;
                case 1:
                    this.data["Damage"] = '7 - 34';
                    this.data["Boostlevel"] = '1';
                    break;
                case 2:
                    this.data["Damage"] = '8 - 44';
                    this.data["Boostlevel"] = '2';
                    break;
                default:
                    this.data["Damage"] = '6 - 24';
                    this.data["Boostlevel"] = '0';
                    break;
            }

            if (!window.weaponManager.isLoaded(this)) {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            return this;
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(NexusHeavyChargedPlasmaGun, ['constructor', 'initBoostableInfo', 'hasMaxBoost', 'getMaxBoost']);





    class NexusChargedPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '6 - 24';
                    this.data["Boostlevel"] = '0';
                    break;
                case 1:
                    this.data["Damage"] = '8 - 44';
                    this.data["Boostlevel"] = '1';
                    break;
        //        case 2:
        //            this.data["Damage"] = '7 - 34';
        //            this.data["Boostlevel"] = '2';
        //            break;
                default:
                    this.data["Damage"] = '6 - 24';
                    this.data["Boostlevel"] = '0';
                    break;
            }

            if (!window.weaponManager.isLoaded(this)) {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            return this;
        }

        override calculateSpecialRangePenalty(distance: number) {
            let distancePenalized = Math.max(0,distance - 10); //ignore first 10 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(NexusChargedPlasmaGun, ['constructor', 'initBoostableInfo', 'calculateSpecialRangePenalty', 'hasMaxBoost', 'getMaxBoost']);









    class NexusLaserSpear extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLaserSpear, ['constructor']);

    class NexusHeavyLaserSpear extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyLaserSpear, ['constructor']);

    class NexusIonGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusIonGun, ['constructor']);

    class NexusTwinIonGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusTwinIonGun, ['constructor']);

    class NexusLightIonGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightIonGun, ['constructor']);

    class NexusLightIonBolter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightIonBolter, ['constructor']);

    class NexusIonBolter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusIonBolter, ['constructor']);

    class NexusDefensePulsar extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDefensePulsar, ['constructor']);

    class NexusEarlyPlasmaWave extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusEarlyPlasmaWave, ['constructor']);

    class NexusRangedEarlyPlasmaWave extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRangedEarlyPlasmaWave, ['constructor']);

    class NexusRangedPlasmaWave extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRangedPlasmaWave, ['constructor']);

    class NexusParticleGrid extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleGrid, ['constructor']);

    class NexusParticleGridFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusParticleGridFtr, ['constructor']);

    class NexusIndustrialLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusIndustrialLaser, ['constructor']);

    class NexusBoltTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusBoltTorpedo, ['constructor']);

    class NexusRangedBoltTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRangedBoltTorpedo, ['constructor']);

    class NexusLightIndustrialLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightIndustrialLaser, ['constructor']);

    class NexusLightSentryGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightSentryGun, ['constructor']);

    class NexusMedSentryGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMedSentryGun, ['constructor']);

    class NexusHeavySentryGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavySentryGun, ['constructor']);

    class NexusAutogun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAutogun, ['constructor']);

    class NexusLaserMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLaserMissile, ['constructor']);

    class NexusHeavyLaserMissile extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyLaserMissile, ['constructor']);

    class NexusFighterTorpedoLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusFighterTorpedoLauncher, ['constructor']);

    class NexusLtPlasmaTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLtPlasmaTorpedo, ['constructor']);

    class NexusHeavyEnhPlasma extends target.Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyEnhPlasma, ['constructor']);

    class NexusMedEnhPlasma extends target.Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusMedEnhPlasma, ['constructor']);

    class NexusLightEnhPlasma extends target.Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightEnhPlasma, ['constructor']);



    class TestGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun, ['constructor']);

    class TestGun2 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun2, ['constructor']);

    class LightParticleBeamFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleBeamFtr, ['constructor']);

    class HvyParticleGunFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyParticleGunFtr, ['constructor']);

    class StdParticleBeamFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(StdParticleBeamFtr, ['constructor']);

    class TwinArrayFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TwinArrayFtr, ['constructor']);

    class TAFtr8 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TAFtr8, ['constructor']);

    class MedPlasmaCannonFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MedPlasmaCannonFtr, ['constructor']);

    class MatterCannonFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MatterCannonFtr, ['constructor']);

    class MCFtr8 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MCFtr8, ['constructor']);

    class BattleLaserFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BattleLaserFtr, ['constructor']);

    class GatlingGunFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GatlingGunFtr, ['constructor']);

    class NexusTestBlaster extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusTestBlaster, ['constructor']);

    //var Enveloper = function  Enveloper(json, ship) {
    //    Weapon.call(this, json, ship);
    //};
    //Enveloper.prototype = Object.create(Weapon.prototype);
    //Enveloper.prototype.constructor =  Enveloper;

    class NexusAntifighterLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusAntifighterLauncher, ['constructor']);

    class NexusDefenseGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusDefenseGun, ['constructor']);

    class NexusWaterCaster extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusWaterCaster, ['constructor']);

    class NexusLtEnhPlasmaFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // legacy calls Plasma here (same constructor, classParents.test.ts)
        }
    }
    legacyPrototype(NexusLtEnhPlasmaFtr, ['constructor']);

    class NexusSmallXrayLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // legacy calls Plasma here (same constructor, classParents.test.ts)
        }
    }
    legacyPrototype(NexusSmallXrayLaser, ['constructor']);



    class NexusPlasmaCharge extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '11 - 20';
                    this.data["Boostlevel"] = '0';
                    break;
                case 1:
                    this.data["Damage"] = '13 - 40';
                    this.data["Boostlevel"] = '1';
                    break;
                case 2:
                    this.data["Damage"] = '15 - 60';
                    this.data["Boostlevel"] = '2';
                    break;
                default:
                    this.data["Damage"] = '11 - 20';
                    this.data["Boostlevel"] = '0';
                    break;
            }
            return this;
        }

        //NexusPlasmaCharge.prototype.getInterceptRating = function () {
        //    return 1 + shipManager.power.getBoost(this);
        //};

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(NexusPlasmaCharge, ['constructor', 'initBoostableInfo', 'hasMaxBoost', 'getMaxBoost']);


    class NexusPlasmaChargeThrust extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '11 - 20';
                    this.data["Boostlevel"] = '0';
                    break;
                case 1:
                    this.data["Damage"] = '13 - 40';
                    this.data["Boostlevel"] = '1';
                    break;
                case 2:
                    this.data["Damage"] = '15 - 60';
                    this.data["Boostlevel"] = '2';
                    break;
                default:
                    this.data["Damage"] = '11 - 20';
                    this.data["Boostlevel"] = '0';
                    break;
            }
            return this;
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(NexusPlasmaChargeThrust, ['constructor', 'initBoostableInfo', 'hasMaxBoost', 'getMaxBoost']);

    class NexusRAMLauncher extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) {
            let distancePenalized = Math.max(0,distance - 20); //ignore first 20 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }
    }
    legacyPrototype(NexusRAMLauncher, ['constructor', 'calculateSpecialRangePenalty']);

    class NexusLightMaser extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightMaser, ['constructor']);

    // legacy defines NexusHeavyMaser twice (`var` both times, the second wins); only this, the published one, is kept
    class NexusHeavyMaser extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusHeavyMaser, ['constructor']);

    class NexusLightRadCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusLightRadCannon, ['constructor']);

    class LtPlasmaCannonFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtPlasmaCannonFtr, ['constructor']);

    class NexusRailgunAccelerator extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusRailgunAccelerator, ['constructor']);

    class NexusSandCaster extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(NexusSandCaster, ['constructor']);


















    /*
    var MultiDefenseLauncher = function  MultiDefenseLauncher(json, ship) {
        Weapon.call(this, json, ship);
    };
    MultiDefenseLauncher.prototype = Object.create(Weapon.prototype);
    MultiDefenseLauncher.prototype.constructor =  MultiDefenseLauncher;
    */
    /*
    var ChaffMissile = function  ChaffMissile(json, ship) {
        Weapon.call(this, json, ship);
    };
    ChaffMissile.prototype = Object.create(Weapon.prototype);
    ChaffMissile.prototype.constructor =  ChaffMissile;

    var StealthMissile = function  StealthMissile(json, ship) {
        Weapon.call(this, json, ship);
    };
    StealthMissile.prototype = Object.create(Weapon.prototype);
    StealthMissile.prototype.constructor =  StealthMissile;
    */

    /*
    var MultiDefenseLauncher = function  MultiDefenseLauncher(json, ship) {
        Ballistic.call(this, json, ship);
    };
    MultiDefenseLauncher.prototype = Object.create(Ballistic.prototype);
    MultiDefenseLauncher.prototype.constructor =  MultiDefenseLauncher;
    */

    class MultiDefenseLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MultiDefenseLauncher, ['constructor']);
    /*
    var AmmoMissileRackD = function AmmoMissileRackD(json, ship) {
        Ballistic.call(this, json, ship);
    };
    AmmoMissileRackD.prototype = Object.create(Ballistic.prototype);
    AmmoMissileRackD.prototype.constructor = AmmoMissileRackD;
    */
    class LaserArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LaserArray, ['constructor']);

    class TestGun1 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun1, ['constructor']);

    class TestGun2a extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun2a, ['constructor']);

    class TestGun3 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun3, ['constructor']);

    class TestGun4 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun4, ['constructor']);

    class TestGun5 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun5, ['constructor']);

    class TestGun6 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun6, ['constructor']);

    class TestGun7 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestGun7, ['constructor']);

    return { NexusKineticBoxLauncher, NexusRangedKineticBoxLauncher, NexusAdvKineticBoxLauncher, NexusChaffLauncherOrig, NexusChaffLauncher, NexusLightDefenseGun, NexusParticleProjectorFtr, NexusParticleProjectorLight, NexusParticleProjectorHeavy, NexusParticleAgitator, NexusProjectorArray, NexusLightProjectorArray, NexusParticleBolter, NexusGasGun, NexusCIDS, NexusRCIDS, NexusACIDS, NexusAutocannon, NexusAutocannonFtr, NexusDualParticleBeam, NexusCoilgun, NexusHeavyCoilgun, NexusDualSlugCannon, NexusAssaultCannon, NexusAssaultCannonBattery, NexusHeavyAssaultCannon, NexusHeavyAssaultCannonBattery, NexusDualXRayLaser, NexusFletchletteGun, NexusHeavyChemicalLaser, NexusHeavyFletchletteGun, NexusHeavyLaserCutter, NexusHeavyParticleArray, NexusHeavyPlasmaGun, NexusHeavyXRayLaser, NexusImpactor, NexusImprovedParticleBeam, NexusInterceptLaser, NexusIonBeam, NexusLargeRocket, NexusLightAssaultCannon, NexusMedAssaultCannon, NexusLightAssaultCannonBattery, NexusLightChemicalLaser, NexusLightCoilgun, NexusLightGasGun, NexusLightGasGunFtr, NexusLightGaussCannon, NexusLightLaserCutter, NexusLightMatterGun, NexusLightParticleArray, NexusLightPlasmaGun, NexusXRayLaser, NexusLightXRayLaser, NexusMatterGun, NexusMediumAttackLaser, NexusLightAttackLaser, NexusMediumChemicalLaser, NexusMedChemicalLaserFtr, NexusMediumPlasmaGun, NexusMicroCannon, NexusMinigun, NexusMinigunFtr, NexusMiniRocket, NexusParticleArray, NexusParticleBolt, NexusPlasmaBombRack, NexusPointDefenseLaser, NexusShatterGun, NexusShatterGunFtr, NexusSpiker, NexusStandardRocket, NexusTwinBolt, NexusTwinParticleBeam, NexusTwinXRayLaser, NexusUltralightRailgun, NexusDartInterceptor, NexusStableDart, NexusStreakInterceptor, NexusStableStreak, NexusGatlingParticleArray, NexusLightBurstBeam, NexusEarlyRocket, NexusSmallEarlyRocket, NexusLargeEarlyRocket, NexusSwarmTorpedo, NexusRangedSwarmTorpedo, NexusHeavySwarmTorpedo, NexusInterceptorArray, NexusDualInterceptLaser, NexusLargeDefenseLaser, NexusAutocannonDefender, NexusLightChargeCannon, NexusChargeCannon, NexusProtector, NexusHeavyPlasmaCharge, LightGatlingGun, NexusFighterArray, NexusMauler, AmmoMag, NexusLightMagGun, NexusHeavyChargedPlasmaGun, NexusChargedPlasmaGun, NexusLaserSpear, NexusHeavyLaserSpear, NexusIonGun, NexusTwinIonGun, NexusLightIonGun, NexusLightIonBolter, NexusIonBolter, NexusDefensePulsar, NexusEarlyPlasmaWave, NexusRangedEarlyPlasmaWave, NexusRangedPlasmaWave, NexusParticleGrid, NexusParticleGridFtr, NexusIndustrialLaser, NexusBoltTorpedo, NexusRangedBoltTorpedo, NexusLightIndustrialLaser, NexusLightSentryGun, NexusMedSentryGun, NexusHeavySentryGun, NexusAutogun, NexusLaserMissile, NexusHeavyLaserMissile, NexusFighterTorpedoLauncher, NexusLtPlasmaTorpedo, NexusHeavyEnhPlasma, NexusMedEnhPlasma, NexusLightEnhPlasma, TestGun, TestGun2, LightParticleBeamFtr, HvyParticleGunFtr, StdParticleBeamFtr, TwinArrayFtr, TAFtr8, MedPlasmaCannonFtr, MatterCannonFtr, MCFtr8, BattleLaserFtr, GatlingGunFtr, NexusTestBlaster, NexusAntifighterLauncher, NexusDefenseGun, NexusWaterCaster, NexusLtEnhPlasmaFtr, NexusSmallXrayLaser, NexusPlasmaCharge, NexusPlasmaChargeThrust, NexusRAMLauncher, NexusLightMaser, NexusHeavyMaser, NexusLightRadCannon, LtPlasmaCannonFtr, NexusRailgunAccelerator, NexusSandCaster, MultiDefenseLauncher, LaserArray, TestGun1, TestGun2a, TestGun3, TestGun4, TestGun5, TestGun6, TestGun7 };
}
