import type { Ship } from '../ship';
// Port of client/model/weapon/customNexus.js (Nexus custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomNexusClasses(target: Window): Record<string, Any> {
    const NexusKineticBoxLauncher: Any = function NexusKineticBoxLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusKineticBoxLauncher.prototype = Object.create(target.Weapon.prototype);
    NexusKineticBoxLauncher.prototype.constructor = NexusKineticBoxLauncher;

    const NexusRangedKineticBoxLauncher: Any = function NexusRangedKineticBoxLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusRangedKineticBoxLauncher.prototype = Object.create(target.Weapon.prototype);
    NexusRangedKineticBoxLauncher.prototype.constructor = NexusRangedKineticBoxLauncher;

    const NexusAdvKineticBoxLauncher: Any = function NexusAdvKineticBoxLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusAdvKineticBoxLauncher.prototype = Object.create(target.Weapon.prototype);
    NexusAdvKineticBoxLauncher.prototype.constructor = NexusAdvKineticBoxLauncher;


    const NexusChaffLauncher: Any = function NexusChaffLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusChaffLauncher.prototype = Object.create(target.Weapon.prototype);
    NexusChaffLauncher.prototype.constructor = NexusChaffLauncher;

    const NexusLightDefenseGun: Any = function NexusLightDefenseGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightDefenseGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightDefenseGun.prototype.constructor = NexusLightDefenseGun;

    const NexusParticleProjectorFtr: Any = function NexusParticleProjectorFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusParticleProjectorFtr.prototype = Object.create(target.Weapon.prototype);
    NexusParticleProjectorFtr.prototype.constructor = NexusParticleProjectorFtr;

    const NexusParticleProjectorLight: Any = function NexusParticleProjectorLight(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusParticleProjectorLight.prototype = Object.create(target.Weapon.prototype);
    NexusParticleProjectorLight.prototype.constructor = NexusParticleProjectorLight;

    const NexusParticleProjectorHeavy: Any = function NexusParticleProjectorHeavy(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusParticleProjectorHeavy.prototype = Object.create(target.Weapon.prototype);
    NexusParticleProjectorHeavy.prototype.constructor = NexusParticleProjectorHeavy;

    const NexusParticleAgitator: Any = function NexusParticleAgitator(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusParticleAgitator.prototype = Object.create(target.Weapon.prototype);
    NexusParticleAgitator.prototype.constructor = NexusParticleAgitator;

    const NexusProjectorArray: Any = function NexusProjectorArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusProjectorArray.prototype = Object.create(target.Weapon.prototype);
    NexusProjectorArray.prototype.constructor = NexusProjectorArray;

    const NexusLightProjectorArray: Any = function NexusLightProjectorArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightProjectorArray.prototype = Object.create(target.Weapon.prototype);
    NexusLightProjectorArray.prototype.constructor = NexusLightProjectorArray;

    const NexusParticleBolter: Any = function NexusParticleBolter(this: Any, json: Any, ship: Ship) {
        window.Particle.call(this, json, ship);
    };
    NexusParticleBolter.prototype = Object.create(target.Weapon.prototype);
    NexusParticleBolter.prototype.constructor = NexusParticleBolter;

    const NexusGasGun: Any = function NexusGasGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusGasGun.prototype = Object.create(target.Weapon.prototype);
    NexusGasGun.prototype.constructor = NexusGasGun;

    const NexusCIDS: Any = function NexusCIDS(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusCIDS.prototype = Object.create(target.Weapon.prototype);
    NexusCIDS.prototype.constructor = NexusCIDS;

    const NexusRCIDS: Any = function NexusRCIDS(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusRCIDS.prototype = Object.create(target.Weapon.prototype);
    NexusRCIDS.prototype.constructor = NexusRCIDS;

    const NexusACIDS: Any = function NexusACIDS(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusACIDS.prototype = Object.create(target.Weapon.prototype);
    NexusACIDS.prototype.constructor = NexusACIDS;

    const NexusAutocannon: Any = function NexusAutocannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusAutocannon.prototype = Object.create(target.Weapon.prototype);
    NexusAutocannon.prototype.constructor = NexusAutocannon;

    const NexusAutocannonFtr: Any = function NexusAutocannonFtr(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusAutocannonFtr.prototype = Object.create(target.Weapon.prototype);
    NexusAutocannonFtr.prototype.constructor = NexusAutocannonFtr;

    const NexusDualParticleBeam: Any = function NexusDualParticleBeam(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusDualParticleBeam.prototype = Object.create(target.Weapon.prototype);
    NexusDualParticleBeam.prototype.constructor = NexusDualParticleBeam;

    const NexusCoilgun: Any = function NexusCoilgun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusCoilgun.prototype = Object.create(target.Weapon.prototype);
    NexusCoilgun.prototype.constructor = NexusCoilgun;

    const NexusHeavyCoilgun: Any = function NexusHeavyCoilgun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyCoilgun.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyCoilgun.prototype.constructor = NexusHeavyCoilgun;

    const NexusDualSlugCannon: Any = function NexusDualSlugCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusDualSlugCannon.prototype = Object.create(target.Weapon.prototype);
    NexusDualSlugCannon.prototype.constructor = NexusDualSlugCannon;

    const NexusAssaultCannon: Any = function NexusAssaultCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusAssaultCannon.prototype = Object.create(target.Weapon.prototype);
    NexusAssaultCannon.prototype.constructor = NexusAssaultCannon;

    const NexusAssaultCannonBattery: Any = function NexusAssaultCannonBattery(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusAssaultCannonBattery.prototype = Object.create(target.Weapon.prototype);
    NexusAssaultCannonBattery.prototype.constructor = NexusAssaultCannonBattery;

    const NexusHeavyAssaultCannon: Any = function NexusHeavyAssaultCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyAssaultCannon.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyAssaultCannon.prototype.constructor = NexusHeavyAssaultCannon;

    const NexusHeavyAssaultCannonBattery: Any = function NexusHeavyAssaultCannonBattery(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyAssaultCannonBattery.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyAssaultCannonBattery.prototype.constructor = NexusHeavyAssaultCannonBattery;

    const NexusDualXRayLaser: Any = function NexusDualXRayLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusDualXRayLaser.prototype = Object.create(target.Weapon.prototype);
    NexusDualXRayLaser.prototype.constructor = NexusDualXRayLaser;

    const NexusFletchletteGun: Any = function NexusFletchletteGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusFletchletteGun.prototype = Object.create(target.Weapon.prototype);
    NexusFletchletteGun.prototype.constructor = NexusFletchletteGun;

    const NexusHeavyChemicalLaser: Any = function NexusHeavyChemicalLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyChemicalLaser.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyChemicalLaser.prototype.constructor = NexusHeavyChemicalLaser;

    const NexusHeavyFletchletteGun: Any = function NexusHeavyFletchletteGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyFletchletteGun.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyFletchletteGun.prototype.constructor = NexusHeavyFletchletteGun;

    const NexusHeavyLaserCutter: Any = function NexusHeavyLaserCutter(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyLaserCutter.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyLaserCutter.prototype.constructor = NexusHeavyLaserCutter;

    const NexusHeavyParticleArray: Any = function NexusHeavyParticleArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyParticleArray.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyParticleArray.prototype.constructor = NexusHeavyParticleArray;

    const NexusHeavyPlasmaGun: Any = function NexusHeavyPlasmaGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyPlasmaGun.prototype.constructor = NexusHeavyPlasmaGun;

    const NexusHeavyXRayLaser: Any = function NexusHeavyXRayLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyXRayLaser.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyXRayLaser.prototype.constructor = NexusHeavyXRayLaser;

    const NexusImpactor: Any = function NexusImpactor(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusImpactor.prototype = Object.create(target.Weapon.prototype);
    NexusImpactor.prototype.constructor = NexusImpactor;

    const NexusImprovedParticleBeam: Any = function NexusImprovedParticleBeam(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusImprovedParticleBeam.prototype = Object.create(target.Weapon.prototype);
    NexusImprovedParticleBeam.prototype.constructor = NexusImprovedParticleBeam;

    const NexusInterceptLaser: Any = function NexusInterceptLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusInterceptLaser.prototype = Object.create(target.Weapon.prototype);
    NexusInterceptLaser.prototype.constructor = NexusInterceptLaser;

    const NexusIonBeam: Any = function NexusIonBeam(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusIonBeam.prototype = Object.create(target.Weapon.prototype);
    NexusIonBeam.prototype.constructor = NexusIonBeam;

    const NexusLargeRocket: Any = function NexusLargeRocket(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLargeRocket.prototype = Object.create(target.Weapon.prototype);
    NexusLargeRocket.prototype.constructor = NexusLargeRocket;

    const NexusLightAssaultCannon: Any = function NexusLightAssaultCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightAssaultCannon.prototype = Object.create(target.Weapon.prototype);
    NexusLightAssaultCannon.prototype.constructor = NexusLightAssaultCannon;

    const NexusMedAssaultCannon: Any = function NexusMedAssaultCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMedAssaultCannon.prototype = Object.create(target.Weapon.prototype);
    NexusMedAssaultCannon.prototype.constructor = NexusMedAssaultCannon;

    const NexusLightAssaultCannonBattery: Any = function NexusLightAssaultCannonBattery(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightAssaultCannonBattery.prototype = Object.create(target.Weapon.prototype);
    NexusLightAssaultCannonBattery.prototype.constructor = NexusLightAssaultCannonBattery;

    const NexusLightChemicalLaser: Any = function NexusLightChemicalLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightChemicalLaser.prototype = Object.create(target.Weapon.prototype);
    NexusLightChemicalLaser.prototype.constructor = NexusLightChemicalLaser;

    const NexusLightCoilgun: Any = function NexusLightCoilgun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightCoilgun.prototype = Object.create(target.Weapon.prototype);
    NexusLightCoilgun.prototype.constructor = NexusLightCoilgun;

    const NexusLightGasGun: Any = function NexusLightGasGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightGasGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightGasGun.prototype.constructor = NexusLightGasGun;

    const NexusLightGasGunFtr: Any = function NexusLightGasGunFtr(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightGasGunFtr.prototype = Object.create(target.Weapon.prototype);
    NexusLightGasGunFtr.prototype.constructor = NexusLightGasGunFtr;

    const NexusLightGaussCannon: Any = function NexusLightGaussCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightGaussCannon.prototype = Object.create(target.Weapon.prototype);
    NexusLightGaussCannon.prototype.constructor = NexusLightGaussCannon;

    const NexusLightLaserCutter: Any = function NexusLightLaserCutter(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightLaserCutter.prototype = Object.create(target.Weapon.prototype);
    NexusLightLaserCutter.prototype.constructor = NexusLightLaserCutter;

    const NexusLightMatterGun: Any = function NexusLightMatterGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightMatterGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightMatterGun.prototype.constructor = NexusLightMatterGun;

    const NexusLightParticleArray: Any = function NexusLightParticleArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightParticleArray.prototype = Object.create(target.Weapon.prototype);
    NexusLightParticleArray.prototype.constructor = NexusLightParticleArray;

    const NexusLightPlasmaGun: Any = function NexusLightPlasmaGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightPlasmaGun.prototype.constructor = NexusLightPlasmaGun;

    const NexusXRayLaser: Any = function NexusXRayLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusXRayLaser.prototype = Object.create(target.Weapon.prototype);
    NexusXRayLaser.prototype.constructor = NexusXRayLaser;

    const NexusLightXRayLaser: Any = function NexusLightXRayLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightXRayLaser.prototype = Object.create(target.Weapon.prototype);
    NexusLightXRayLaser.prototype.constructor = NexusLightXRayLaser;

    const NexusMatterGun: Any = function NexusMatterGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMatterGun.prototype = Object.create(target.Weapon.prototype);
    NexusMatterGun.prototype.constructor = NexusMatterGun;

    const NexusMediumAttackLaser: Any = function NexusMediumAttackLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMediumAttackLaser.prototype = Object.create(target.Weapon.prototype);
    NexusMediumAttackLaser.prototype.constructor = NexusMediumAttackLaser;

    const NexusLightAttackLaser: Any = function NexusLightAttackLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightAttackLaser.prototype = Object.create(target.Weapon.prototype);
    NexusLightAttackLaser.prototype.constructor = NexusLightAttackLaser;

    const NexusMediumChemicalLaser: Any = function NexusMediumChemicalLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMediumChemicalLaser.prototype = Object.create(target.Weapon.prototype);
    NexusMediumChemicalLaser.prototype.constructor = NexusMediumChemicalLaser;

    const NexusMedChemicalLaserFtr: Any = function NexusMedChemicalLaserFtr(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMedChemicalLaserFtr.prototype = Object.create(target.Weapon.prototype);
    NexusMedChemicalLaserFtr.prototype.constructor = NexusMedChemicalLaserFtr;

    const NexusMediumPlasmaGun: Any = function NexusMediumPlasmaGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMediumPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    NexusMediumPlasmaGun.prototype.constructor = NexusMediumPlasmaGun;

    const NexusMicroCannon: Any = function NexusMicroCannon(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMicroCannon.prototype = Object.create(target.Weapon.prototype);
    NexusMicroCannon.prototype.constructor = NexusMicroCannon;

    const NexusMinigun: Any = function NexusMinigun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMinigun.prototype = Object.create(target.Weapon.prototype);
    NexusMinigun.prototype.constructor = NexusMinigun;

    const NexusMinigunFtr: Any = function NexusMinigunFtr(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMinigunFtr.prototype = Object.create(target.Weapon.prototype);
    NexusMinigunFtr.prototype.constructor = NexusMinigunFtr;

    const NexusMiniRocket: Any = function NexusMiniRocket(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusMiniRocket.prototype = Object.create(target.Weapon.prototype);
    NexusMiniRocket.prototype.constructor = NexusMiniRocket;

    const NexusParticleArray: Any = function NexusParticleArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusParticleArray.prototype = Object.create(target.Weapon.prototype);
    NexusParticleArray.prototype.constructor = NexusParticleArray;

    const NexusParticleBolt: Any = function NexusParticleBolt(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusParticleBolt.prototype = Object.create(target.Weapon.prototype);
    NexusParticleBolt.prototype.constructor = NexusParticleBolt;

    const NexusPlasmaBombRack: Any = function NexusPlasmaBombRack(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusPlasmaBombRack.prototype = Object.create(target.Weapon.prototype);
    NexusPlasmaBombRack.prototype.constructor = NexusPlasmaBombRack;

    const NexusPointDefenseLaser: Any = function NexusPointDefenseLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusPointDefenseLaser.prototype = Object.create(target.Weapon.prototype);
    NexusPointDefenseLaser.prototype.constructor = NexusPointDefenseLaser;

    const NexusShatterGun: Any = function NexusShatterGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusShatterGun.prototype = Object.create(target.Weapon.prototype);
    NexusShatterGun.prototype.constructor = NexusShatterGun;

    const NexusShatterGunFtr: Any = function NexusShatterGunFtr(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusShatterGunFtr.prototype = Object.create(target.Weapon.prototype);
    NexusShatterGunFtr.prototype.constructor = NexusShatterGunFtr;

    const NexusSpiker: Any = function NexusSpiker(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusSpiker.prototype = Object.create(target.Weapon.prototype);
    NexusSpiker.prototype.constructor = NexusSpiker;

    const NexusStandardRocket: Any = function NexusStandardRocket(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusStandardRocket.prototype = Object.create(target.Weapon.prototype);
    NexusStandardRocket.prototype.constructor = NexusStandardRocket;

    const NexusTwinBolt: Any = function NexusTwinBolt(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusTwinBolt.prototype = Object.create(target.Weapon.prototype);
    NexusTwinBolt.prototype.constructor = NexusTwinBolt;

    const NexusTwinParticleBeam: Any = function NexusTwinParticleBeam(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusTwinParticleBeam.prototype = Object.create(target.Weapon.prototype);
    NexusTwinParticleBeam.prototype.constructor = NexusTwinParticleBeam;

    const NexusTwinXRayLaser: Any = function NexusTwinXRayLaser(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusTwinXRayLaser.prototype = Object.create(target.Weapon.prototype);
    NexusTwinXRayLaser.prototype.constructor = NexusTwinXRayLaser;

    const NexusUltralightRailgun: Any = function NexusUltralightRailgun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusUltralightRailgun.prototype = Object.create(target.Weapon.prototype);
    NexusUltralightRailgun.prototype.constructor = NexusUltralightRailgun;

    const NexusDartInterceptor: Any = function NexusDartInterceptor(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusDartInterceptor.prototype = Object.create(target.Weapon.prototype);
    NexusDartInterceptor.prototype.constructor = NexusDartInterceptor;

    const NexusStreakInterceptor: Any = function NexusStreakInterceptor(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusStreakInterceptor.prototype = Object.create(target.Weapon.prototype);
    NexusStreakInterceptor.prototype.constructor = NexusStreakInterceptor;

    const NexusGatlingParticleArray: Any = function NexusGatlingParticleArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusGatlingParticleArray.prototype = Object.create(target.Weapon.prototype);
    NexusGatlingParticleArray.prototype.constructor = NexusGatlingParticleArray;

    const NexusLightBurstBeam: Any = function NexusLightBurstBeam(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLightBurstBeam.prototype = Object.create(target.Weapon.prototype);
    NexusLightBurstBeam.prototype.constructor = NexusLightBurstBeam;

    const NexusEarlyRocket: Any = function NexusEarlyRocket(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusEarlyRocket.prototype = Object.create(target.Weapon.prototype);
    NexusEarlyRocket.prototype.constructor = NexusEarlyRocket;

    const NexusSmallEarlyRocket: Any = function NexusSmallEarlyRocket(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusSmallEarlyRocket.prototype = Object.create(target.Weapon.prototype);
    NexusSmallEarlyRocket.prototype.constructor = NexusSmallEarlyRocket;

    const NexusLargeEarlyRocket: Any = function NexusLargeEarlyRocket(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLargeEarlyRocket.prototype = Object.create(target.Weapon.prototype);
    NexusLargeEarlyRocket.prototype.constructor = NexusLargeEarlyRocket;

    const NexusSwarmTorpedo: Any = function  NexusSwarmTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusSwarmTorpedo.prototype = Object.create(target.Weapon.prototype);
    NexusSwarmTorpedo.prototype.constructor =  NexusSwarmTorpedo;

    const NexusRangedSwarmTorpedo: Any = function  NexusRangedSwarmTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusRangedSwarmTorpedo.prototype = Object.create(target.Weapon.prototype);
    NexusRangedSwarmTorpedo.prototype.constructor =  NexusRangedSwarmTorpedo;

    const NexusHeavySwarmTorpedo: Any = function  NexusHeavySwarmTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusHeavySwarmTorpedo.prototype = Object.create(target.Weapon.prototype);
    NexusHeavySwarmTorpedo.prototype.constructor =  NexusHeavySwarmTorpedo;

    let NexusHeavyMaser: Any = function  NexusHeavyMaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusHeavyMaser.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyMaser.prototype.constructor =  NexusHeavyMaser;

    const NexusInterceptorArray: Any = function  NexusInterceptorArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusInterceptorArray.prototype = Object.create(target.Weapon.prototype);
    NexusInterceptorArray.prototype.constructor =  NexusInterceptorArray;

    const NexusDualInterceptLaser: Any = function  NexusDualInterceptLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusDualInterceptLaser.prototype = Object.create(target.Weapon.prototype);
    NexusDualInterceptLaser.prototype.constructor =  NexusDualInterceptLaser;

    const NexusLargeDefenseLaser: Any = function  NexusLargeDefenseLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLargeDefenseLaser.prototype = Object.create(target.Weapon.prototype);
    NexusLargeDefenseLaser.prototype.constructor =  NexusLargeDefenseLaser;

    const NexusAutocannonDefender: Any = function  NexusAutocannonDefender(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusAutocannonDefender.prototype = Object.create(target.Weapon.prototype);
    NexusAutocannonDefender.prototype.constructor =  NexusAutocannonDefender;

    const NexusLightChargeCannon: Any = function  NexusLightChargeCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightChargeCannon.prototype = Object.create(target.Weapon.prototype);
    NexusLightChargeCannon.prototype.constructor =  NexusLightChargeCannon;

    const NexusChargeCannon: Any = function  NexusChargeCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusChargeCannon.prototype = Object.create(target.Weapon.prototype);
    NexusChargeCannon.prototype.constructor =  NexusChargeCannon;

    const NexusProtector: Any = function  NexusProtector(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusProtector.prototype = Object.create(target.Weapon.prototype);
    NexusProtector.prototype.constructor =  NexusProtector;

    const NexusHeavyPlasmaCharge: Any = function NexusHeavyPlasmaCharge(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    NexusHeavyPlasmaCharge.prototype = Object.create(target.Torpedo.prototype);
    NexusHeavyPlasmaCharge.prototype.constructor = NexusHeavyPlasmaCharge;
    NexusHeavyPlasmaCharge.prototype.calculateSpecialRangePenalty = function (distance: Any) {
        let distancePenalized = Math.max(0,distance - 12); //ignore first 12 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };

    const LightGatlingGun: Any = function  LightGatlingGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LightGatlingGun.prototype = Object.create(target.Weapon.prototype);
    LightGatlingGun.prototype.constructor =  LightGatlingGun;

    const NexusFighterArray: Any = function  NexusFighterArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusFighterArray.prototype = Object.create(target.Weapon.prototype);
    NexusFighterArray.prototype.constructor =  NexusFighterArray;

    const NexusMauler: Any = function  NexusMauler(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusMauler.prototype = Object.create(target.Weapon.prototype);
    NexusMauler.prototype.constructor =  NexusMauler;

    const AmmoMag: Any = function AmmoMag(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
    };
    AmmoMag.prototype = Object.create(target.ShipSystem.prototype);
    AmmoMag.prototype.constructor = AmmoMag;

    const NexusLightMagGun: Any = function NexusLightMagGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightMagGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightMagGun.prototype.constructor = NexusLightMagGun;




    const NexusHeavyChargedPlasmaGun: Any = function  NexusHeavyChargedPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusHeavyChargedPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyChargedPlasmaGun.prototype.constructor =  NexusHeavyChargedPlasmaGun;

    NexusHeavyChargedPlasmaGun.prototype.initBoostableInfo = function () {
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
    };

    NexusHeavyChargedPlasmaGun.prototype.hasMaxBoost = function () {
        return true;
    };

    NexusHeavyChargedPlasmaGun.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };





    const NexusChargedPlasmaGun: Any = function  NexusChargedPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusChargedPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    NexusChargedPlasmaGun.prototype.constructor =  NexusChargedPlasmaGun;
    NexusChargedPlasmaGun.prototype.initBoostableInfo = function () {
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
    };
    NexusChargedPlasmaGun.prototype.calculateSpecialRangePenalty = function (distance: Any) {
        let distancePenalized = Math.max(0,distance - 10); //ignore first 10 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };


    NexusChargedPlasmaGun.prototype.hasMaxBoost = function () {
        return true;
    };

    NexusChargedPlasmaGun.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };









    const NexusLaserSpear: Any = function  NexusLaserSpear(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLaserSpear.prototype = Object.create(target.Weapon.prototype);
    NexusLaserSpear.prototype.constructor =  NexusLaserSpear;

    const NexusHeavyLaserSpear: Any = function  NexusHeavyLaserSpear(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusHeavyLaserSpear.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyLaserSpear.prototype.constructor =  NexusHeavyLaserSpear;

    const NexusIonGun: Any = function  NexusIonGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusIonGun.prototype = Object.create(target.Weapon.prototype);
    NexusIonGun.prototype.constructor =  NexusIonGun;

    const NexusTwinIonGun: Any = function  NexusTwinIonGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusTwinIonGun.prototype = Object.create(target.Weapon.prototype);
    NexusTwinIonGun.prototype.constructor =  NexusTwinIonGun;

    const NexusLightIonGun: Any = function  NexusLightIonGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightIonGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightIonGun.prototype.constructor =  NexusLightIonGun;

    const NexusLightIonBolter: Any = function  NexusLightIonBolter(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightIonBolter.prototype = Object.create(target.Weapon.prototype);
    NexusLightIonBolter.prototype.constructor =  NexusLightIonBolter;

    const NexusIonBolter: Any = function  NexusIonBolter(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusIonBolter.prototype = Object.create(target.Weapon.prototype);
    NexusIonBolter.prototype.constructor =  NexusIonBolter;

    const NexusDefensePulsar: Any = function  NexusDefensePulsar(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusDefensePulsar.prototype = Object.create(target.Weapon.prototype);
    NexusDefensePulsar.prototype.constructor =  NexusDefensePulsar;

    const NexusEarlyPlasmaWave: Any = function  NexusEarlyPlasmaWave(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusEarlyPlasmaWave.prototype = Object.create(target.Weapon.prototype);
    NexusEarlyPlasmaWave.prototype.constructor =  NexusEarlyPlasmaWave;

    const NexusRangedEarlyPlasmaWave: Any = function  NexusRangedEarlyPlasmaWave(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusRangedEarlyPlasmaWave.prototype = Object.create(target.Weapon.prototype);
    NexusRangedEarlyPlasmaWave.prototype.constructor =  NexusRangedEarlyPlasmaWave;

    const NexusRangedPlasmaWave: Any = function  NexusRangedPlasmaWave(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusRangedPlasmaWave.prototype = Object.create(target.Weapon.prototype);
    NexusRangedPlasmaWave.prototype.constructor =  NexusRangedPlasmaWave;

    const NexusParticleGrid: Any = function  NexusParticleGrid(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusParticleGrid.prototype = Object.create(target.Weapon.prototype);
    NexusParticleGrid.prototype.constructor =  NexusParticleGrid;

    const NexusParticleGridFtr: Any = function  NexusParticleGridFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusParticleGridFtr.prototype = Object.create(target.Weapon.prototype);
    NexusParticleGridFtr.prototype.constructor =  NexusParticleGridFtr;

    const NexusIndustrialLaser: Any = function  NexusIndustrialLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusIndustrialLaser.prototype = Object.create(target.Weapon.prototype);
    NexusIndustrialLaser.prototype.constructor =  NexusIndustrialLaser;

    const NexusBoltTorpedo: Any = function  NexusBoltTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusBoltTorpedo.prototype = Object.create(target.Weapon.prototype);
    NexusBoltTorpedo.prototype.constructor =  NexusBoltTorpedo;

    const NexusRangedBoltTorpedo: Any = function  NexusRangedBoltTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusRangedBoltTorpedo.prototype = Object.create(target.Weapon.prototype);
    NexusRangedBoltTorpedo.prototype.constructor =  NexusRangedBoltTorpedo;

    const NexusLightIndustrialLaser: Any = function  NexusLightIndustrialLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightIndustrialLaser.prototype = Object.create(target.Weapon.prototype);
    NexusLightIndustrialLaser.prototype.constructor =  NexusLightIndustrialLaser;

    const NexusLightSentryGun: Any = function  NexusLightSentryGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLightSentryGun.prototype = Object.create(target.Weapon.prototype);
    NexusLightSentryGun.prototype.constructor =  NexusLightSentryGun;

    const NexusMedSentryGun: Any = function  NexusMedSentryGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusMedSentryGun.prototype = Object.create(target.Weapon.prototype);
    NexusMedSentryGun.prototype.constructor =  NexusMedSentryGun;

    const NexusHeavySentryGun: Any = function NexusHeavySentryGun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavySentryGun.prototype = Object.create(target.Weapon.prototype);
    NexusHeavySentryGun.prototype.constructor = NexusHeavySentryGun;

    const NexusAutogun: Any = function NexusAutogun(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusAutogun.prototype = Object.create(target.Weapon.prototype);
    NexusAutogun.prototype.constructor = NexusAutogun;

    const NexusLaserMissile: Any = function NexusLaserMissile(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusLaserMissile.prototype = Object.create(target.Weapon.prototype);
    NexusLaserMissile.prototype.constructor = NexusLaserMissile;

    const NexusHeavyLaserMissile: Any = function NexusHeavyLaserMissile(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    NexusHeavyLaserMissile.prototype = Object.create(target.Weapon.prototype);
    NexusHeavyLaserMissile.prototype.constructor = NexusHeavyLaserMissile;

    const NexusFighterTorpedoLauncher: Any = function  NexusFighterTorpedoLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusFighterTorpedoLauncher.prototype = Object.create(target.Weapon.prototype);
    NexusFighterTorpedoLauncher.prototype.constructor =  NexusFighterTorpedoLauncher;

    const NexusLtPlasmaTorpedo: Any = function  NexusLtPlasmaTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusLtPlasmaTorpedo.prototype = Object.create(target.Weapon.prototype);
    NexusLtPlasmaTorpedo.prototype.constructor =  NexusLtPlasmaTorpedo;

    const NexusHeavyEnhPlasma: Any = function NexusHeavyEnhPlasma(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    NexusHeavyEnhPlasma.prototype = Object.create(target.Plasma.prototype);
    NexusHeavyEnhPlasma.prototype.constructor = NexusHeavyEnhPlasma;

    const NexusMedEnhPlasma: Any = function NexusMedEnhPlasma(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    NexusMedEnhPlasma.prototype = Object.create(target.Plasma.prototype);
    NexusMedEnhPlasma.prototype.constructor = NexusMedEnhPlasma;

    const NexusLightEnhPlasma: Any = function NexusLightEnhPlasma(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    NexusLightEnhPlasma.prototype = Object.create(target.Plasma.prototype);
    NexusLightEnhPlasma.prototype.constructor = NexusLightEnhPlasma;



    const TestGun: Any = function  TestGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun.prototype = Object.create(target.Weapon.prototype);
    TestGun.prototype.constructor =  TestGun;

    const TestGun2: Any = function  TestGun2(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun2.prototype = Object.create(target.Weapon.prototype);
    TestGun2.prototype.constructor =  TestGun2;

    const LightParticleBeamFtr: Any = function  LightParticleBeamFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LightParticleBeamFtr.prototype = Object.create(target.Weapon.prototype);
    LightParticleBeamFtr.prototype.constructor =  LightParticleBeamFtr;

    const HvyParticleGunFtr: Any = function  HvyParticleGunFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    HvyParticleGunFtr.prototype = Object.create(target.Weapon.prototype);
    HvyParticleGunFtr.prototype.constructor =  HvyParticleGunFtr;

    const StdParticleBeamFtr: Any = function  StdParticleBeamFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    StdParticleBeamFtr.prototype = Object.create(target.Weapon.prototype);
    StdParticleBeamFtr.prototype.constructor =  StdParticleBeamFtr;

    const TwinArrayFtr: Any = function  TwinArrayFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TwinArrayFtr.prototype = Object.create(target.Weapon.prototype);
    TwinArrayFtr.prototype.constructor =  TwinArrayFtr;

    const TAFtr8: Any = function  TAFtr8(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TAFtr8.prototype = Object.create(target.Weapon.prototype);
    TAFtr8.prototype.constructor =  TAFtr8;

    const MedPlasmaCannonFtr: Any = function  MedPlasmaCannonFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MedPlasmaCannonFtr.prototype = Object.create(target.Weapon.prototype);
    MedPlasmaCannonFtr.prototype.constructor =  MedPlasmaCannonFtr;

    const MatterCannonFtr: Any = function  MatterCannonFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MatterCannonFtr.prototype = Object.create(target.Weapon.prototype);
    MatterCannonFtr.prototype.constructor =  MatterCannonFtr;

    const MCFtr8: Any = function  MCFtr8(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MCFtr8.prototype = Object.create(target.Weapon.prototype);
    MCFtr8.prototype.constructor =  MCFtr8;

    const BattleLaserFtr: Any = function  BattleLaserFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BattleLaserFtr.prototype = Object.create(target.Weapon.prototype);
    BattleLaserFtr.prototype.constructor =  BattleLaserFtr;

    const GatlingGunFtr: Any = function  GatlingGunFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    GatlingGunFtr.prototype = Object.create(target.Weapon.prototype);
    GatlingGunFtr.prototype.constructor =  GatlingGunFtr;

    const NexusTestBlaster: Any = function  NexusTestBlaster(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusTestBlaster.prototype = Object.create(target.Weapon.prototype);
    NexusTestBlaster.prototype.constructor =  NexusTestBlaster;

    //var Enveloper = function  Enveloper(json, ship) {
    //    Weapon.call(this, json, ship);
    //};
    //Enveloper.prototype = Object.create(Weapon.prototype);
    //Enveloper.prototype.constructor =  Enveloper;

    const NexusAntifighterLauncher: Any = function  NexusAntifighterLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusAntifighterLauncher.prototype = Object.create(target.Weapon.prototype);
    NexusAntifighterLauncher.prototype.constructor =  NexusAntifighterLauncher;

    const NexusDefenseGun: Any = function  NexusDefenseGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusDefenseGun.prototype = Object.create(target.Weapon.prototype);
    NexusDefenseGun.prototype.constructor =  NexusDefenseGun;

    const NexusWaterCaster: Any = function  NexusWaterCaster(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusWaterCaster.prototype = Object.create(target.Weapon.prototype);
    NexusWaterCaster.prototype.constructor =  NexusWaterCaster;

    const NexusLtEnhPlasmaFtr: Any = function  NexusLtEnhPlasmaFtr(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    NexusLtEnhPlasmaFtr.prototype = Object.create(target.Weapon.prototype);
    NexusLtEnhPlasmaFtr.prototype.constructor =  NexusLtEnhPlasmaFtr;

    const NexusSmallXrayLaser: Any = function  NexusSmallXrayLaser(this: Any, json: Any, ship: Ship) {
        window.Plasma.call(this, json, ship);
    };
    NexusSmallXrayLaser.prototype = Object.create(target.Weapon.prototype);
    NexusSmallXrayLaser.prototype.constructor =  NexusSmallXrayLaser;



    const NexusPlasmaCharge: Any = function NexusPlasmaCharge(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusPlasmaCharge.prototype = Object.create(target.Weapon.prototype);
    NexusPlasmaCharge.prototype.constructor = NexusPlasmaCharge;

    NexusPlasmaCharge.prototype.initBoostableInfo = function () {
        // Needed because it can change during initial phase
        // because of adding extra power.

        if (window.weaponManager.isLoaded(this)) {
            /*no longer needed!        */
        } else {
            let count = window.shipManager.power.getBoost(this);

            for (let i = 0; i < count; i++) {
                window.shipManager.power.unsetBoost(null, this);
            }
        }

    //    this.intercept = this.getInterceptRating();
    //    this.data.Intercept = this.getInterceptRating() * -5;

        return this;
    };

    //NexusPlasmaCharge.prototype.getInterceptRating = function () {
    //    return 1 + shipManager.power.getBoost(this);
    //};

    NexusPlasmaCharge.prototype.hasMaxBoost = function () {
        return true;
    };

    NexusPlasmaCharge.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };

    NexusPlasmaCharge.prototype.initBoostableInfo = function () {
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
    };


    const NexusPlasmaChargeThrust: Any = function NexusPlasmaChargeThrust(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    NexusPlasmaChargeThrust.prototype = Object.create(target.Weapon.prototype);
    NexusPlasmaChargeThrust.prototype.constructor = NexusPlasmaChargeThrust;

    NexusPlasmaChargeThrust.prototype.initBoostableInfo = function () {
        // Needed because it can change during initial phase
        // because of adding extra power.

        if (window.weaponManager.isLoaded(this)) {
            /*no longer needed!        */
        } else {
            let count = window.shipManager.power.getBoost(this);

            for (let i = 0; i < count; i++) {
                window.shipManager.power.unsetBoost(null, this);
            }
        }
        return this;
    };

    NexusPlasmaChargeThrust.prototype.hasMaxBoost = function () {
        return true;
    };

    NexusPlasmaChargeThrust.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };

    NexusPlasmaChargeThrust.prototype.initBoostableInfo = function () {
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
    };

    const NexusRAMLauncher: Any = function NexusRAMLauncher(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    NexusRAMLauncher.prototype = Object.create(target.Torpedo.prototype);
    NexusRAMLauncher.prototype.constructor = NexusRAMLauncher;
    NexusRAMLauncher.prototype.calculateSpecialRangePenalty = function (distance: Any) {
        let distancePenalized = Math.max(0,distance - 20); //ignore first 20 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };

    const NexusLightMaser: Any = function NexusLightMaser(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    NexusLightMaser.prototype = Object.create(target.Laser.prototype);
    NexusLightMaser.prototype.constructor = NexusLightMaser;

    // legacy defines NexusHeavyMaser twice (`var` both times): one variable, reassigned here
    NexusHeavyMaser = function NexusHeavyMaser(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    NexusHeavyMaser.prototype = Object.create(target.Laser.prototype);
    NexusHeavyMaser.prototype.constructor = NexusHeavyMaser;

    const NexusLightRadCannon: Any = function(this: Any, json: Any, ship: Ship)
    {
        window.Weapon.call( this, json, ship);
    }
    NexusLightRadCannon.prototype = Object.create( target.Weapon.prototype );
    NexusLightRadCannon.prototype.constructor = NexusLightRadCannon;

    const LtPlasmaCannonFtr: Any = function LtPlasmaCannonFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LtPlasmaCannonFtr.prototype = Object.create(target.Weapon.prototype);
    LtPlasmaCannonFtr.prototype.constructor = LtPlasmaCannonFtr;

    const NexusRailgunAccelerator: Any = function NexusRailgunAccelerator(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    NexusRailgunAccelerator.prototype = Object.create(target.Matter.prototype);
    NexusRailgunAccelerator.prototype.constructor = NexusRailgunAccelerator;

    const NexusSandCaster: Any = function NexusSandCaster(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    NexusSandCaster.prototype = Object.create(target.Matter.prototype);
    NexusSandCaster.prototype.constructor = NexusSandCaster;


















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

    const MultiDefenseLauncher: Any = function  MultiDefenseLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    MultiDefenseLauncher.prototype = Object.create(target.Weapon.prototype);
    MultiDefenseLauncher.prototype.constructor =  MultiDefenseLauncher;
    /*
    var AmmoMissileRackD = function AmmoMissileRackD(json, ship) {
        Ballistic.call(this, json, ship);
    };
    AmmoMissileRackD.prototype = Object.create(Ballistic.prototype);
    AmmoMissileRackD.prototype.constructor = AmmoMissileRackD;
    */
    const LaserArray: Any = function  LaserArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LaserArray.prototype = Object.create(target.Weapon.prototype);
    LaserArray.prototype.constructor =  LaserArray;

    const TestGun1: Any = function  TestGun1(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun1.prototype = Object.create(target.Weapon.prototype);
    TestGun1.prototype.constructor =  TestGun1;

    const TestGun2a: Any = function  TestGun2a(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun2a.prototype = Object.create(target.Weapon.prototype);
    TestGun2a.prototype.constructor =  TestGun2a;

    const TestGun3: Any = function  TestGun3(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun3.prototype = Object.create(target.Weapon.prototype);
    TestGun3.prototype.constructor =  TestGun3;

    const TestGun4: Any = function  TestGun4(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun4.prototype = Object.create(target.Weapon.prototype);
    TestGun4.prototype.constructor =  TestGun4;

    const TestGun5: Any = function  TestGun5(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun5.prototype = Object.create(target.Weapon.prototype);
    TestGun5.prototype.constructor =  TestGun5;

    const TestGun6: Any = function  TestGun6(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun6.prototype = Object.create(target.Weapon.prototype);
    TestGun6.prototype.constructor =  TestGun6;

    const TestGun7: Any = function  TestGun7(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestGun7.prototype = Object.create(target.Weapon.prototype);
    TestGun7.prototype.constructor =  TestGun7;

    return { NexusKineticBoxLauncher, NexusRangedKineticBoxLauncher, NexusAdvKineticBoxLauncher, NexusChaffLauncher, NexusLightDefenseGun, NexusParticleProjectorFtr, NexusParticleProjectorLight, NexusParticleProjectorHeavy, NexusParticleAgitator, NexusProjectorArray, NexusLightProjectorArray, NexusParticleBolter, NexusGasGun, NexusCIDS, NexusRCIDS, NexusACIDS, NexusAutocannon, NexusAutocannonFtr, NexusDualParticleBeam, NexusCoilgun, NexusHeavyCoilgun, NexusDualSlugCannon, NexusAssaultCannon, NexusAssaultCannonBattery, NexusHeavyAssaultCannon, NexusHeavyAssaultCannonBattery, NexusDualXRayLaser, NexusFletchletteGun, NexusHeavyChemicalLaser, NexusHeavyFletchletteGun, NexusHeavyLaserCutter, NexusHeavyParticleArray, NexusHeavyPlasmaGun, NexusHeavyXRayLaser, NexusImpactor, NexusImprovedParticleBeam, NexusInterceptLaser, NexusIonBeam, NexusLargeRocket, NexusLightAssaultCannon, NexusMedAssaultCannon, NexusLightAssaultCannonBattery, NexusLightChemicalLaser, NexusLightCoilgun, NexusLightGasGun, NexusLightGasGunFtr, NexusLightGaussCannon, NexusLightLaserCutter, NexusLightMatterGun, NexusLightParticleArray, NexusLightPlasmaGun, NexusXRayLaser, NexusLightXRayLaser, NexusMatterGun, NexusMediumAttackLaser, NexusLightAttackLaser, NexusMediumChemicalLaser, NexusMedChemicalLaserFtr, NexusMediumPlasmaGun, NexusMicroCannon, NexusMinigun, NexusMinigunFtr, NexusMiniRocket, NexusParticleArray, NexusParticleBolt, NexusPlasmaBombRack, NexusPointDefenseLaser, NexusShatterGun, NexusShatterGunFtr, NexusSpiker, NexusStandardRocket, NexusTwinBolt, NexusTwinParticleBeam, NexusTwinXRayLaser, NexusUltralightRailgun, NexusDartInterceptor, NexusStreakInterceptor, NexusGatlingParticleArray, NexusLightBurstBeam, NexusEarlyRocket, NexusSmallEarlyRocket, NexusLargeEarlyRocket, NexusSwarmTorpedo, NexusRangedSwarmTorpedo, NexusHeavySwarmTorpedo, NexusInterceptorArray, NexusDualInterceptLaser, NexusLargeDefenseLaser, NexusAutocannonDefender, NexusLightChargeCannon, NexusChargeCannon, NexusProtector, NexusHeavyPlasmaCharge, LightGatlingGun, NexusFighterArray, NexusMauler, AmmoMag, NexusLightMagGun, NexusHeavyChargedPlasmaGun, NexusChargedPlasmaGun, NexusLaserSpear, NexusHeavyLaserSpear, NexusIonGun, NexusTwinIonGun, NexusLightIonGun, NexusLightIonBolter, NexusIonBolter, NexusDefensePulsar, NexusEarlyPlasmaWave, NexusRangedEarlyPlasmaWave, NexusRangedPlasmaWave, NexusParticleGrid, NexusParticleGridFtr, NexusIndustrialLaser, NexusBoltTorpedo, NexusRangedBoltTorpedo, NexusLightIndustrialLaser, NexusLightSentryGun, NexusMedSentryGun, NexusHeavySentryGun, NexusAutogun, NexusLaserMissile, NexusHeavyLaserMissile, NexusFighterTorpedoLauncher, NexusLtPlasmaTorpedo, NexusHeavyEnhPlasma, NexusMedEnhPlasma, NexusLightEnhPlasma, TestGun, TestGun2, LightParticleBeamFtr, HvyParticleGunFtr, StdParticleBeamFtr, TwinArrayFtr, TAFtr8, MedPlasmaCannonFtr, MatterCannonFtr, MCFtr8, BattleLaserFtr, GatlingGunFtr, NexusTestBlaster, NexusAntifighterLauncher, NexusDefenseGun, NexusWaterCaster, NexusLtEnhPlasmaFtr, NexusSmallXrayLaser, NexusPlasmaCharge, NexusPlasmaChargeThrust, NexusRAMLauncher, NexusLightMaser, NexusHeavyMaser, NexusLightRadCannon, LtPlasmaCannonFtr, NexusRailgunAccelerator, NexusSandCaster, MultiDefenseLauncher, LaserArray, TestGun1, TestGun2a, TestGun3, TestGun4, TestGun5, TestGun6, TestGun7 };
}
