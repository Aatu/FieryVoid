import type { Ship } from '../ship';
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

    const SWFighterLaser: Any = function SWFighterLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWFighterLaser.prototype = Object.create(target.Weapon.prototype);
    SWFighterLaser.prototype.constructor = SWFighterLaser;

    const SWFighterIon: Any = function SWFighterIon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWFighterIon.prototype = Object.create(target.Weapon.prototype);
    SWFighterIon.prototype.constructor = SWFighterIon;

    const SWFtrProtonTorpedo: Any = function SWFtrProtonTorpedo(this: Any, json: Any, ship: Ship) {
        window.Ammo.call(this, json, ship);
        //this.range = 8;
        this.hitChanceMod = 0;
    };
    SWFtrProtonTorpedo.prototype = Object.create(target.Ammo.prototype);
    SWFtrProtonTorpedo.prototype.constructor = SWFtrProtonTorpedo;

    const SWFtrProtonTorpedoLauncher: Any = function SWFtrProtonTorpedoLauncher(this: Any, json: Any, ship: Ship) {
        window.FighterMissileRack.call(this, json, ship);
    };
    SWFtrProtonTorpedoLauncher.prototype = Object.create(target.FighterMissileRack.prototype);
    SWFtrProtonTorpedoLauncher.prototype.constructor = SWFtrProtonTorpedoLauncher;

    const SWFtrConcMissile: Any = function SWFtrConcMissile(this: Any, json: Any, ship: Ship) {
        window.Ammo.call(this, json, ship);
        //this.range = 6;
        this.hitChanceMod = 0;
    };
    SWFtrConcMissile.prototype = Object.create(target.Ammo.prototype);
    SWFtrConcMissile.prototype.constructor = SWFtrConcMissile;

    const SWFtrConcMissileLauncher: Any = function SWFtrConcMissileLauncher(this: Any, json: Any, ship: Ship) {
        window.FighterMissileRack.call(this, json, ship);
    };
    SWFtrConcMissileLauncher.prototype = Object.create(target.FighterMissileRack.prototype);
    SWFtrConcMissileLauncher.prototype.constructor = SWFtrConcMissileLauncher;

    const SWLightLaser: Any = function SWLightLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWLightLaser.prototype = Object.create(target.Weapon.prototype);
    SWLightLaser.prototype.constructor = SWLightLaser;

    const SWMediumLaser: Any = function SWMediumLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWMediumLaser.prototype = Object.create(target.Weapon.prototype);
    SWMediumLaser.prototype.constructor = SWMediumLaser;

    const SWHeavyLaser: Any = function SWHeavyLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWHeavyLaser.prototype = Object.create(target.Weapon.prototype);
    SWHeavyLaser.prototype.constructor = SWHeavyLaser;

    const SWLightTLaser: Any = function SWLightTLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWLightTLaser.prototype = Object.create(target.Weapon.prototype);
    SWLightTLaser.prototype.constructor = SWLightTLaser;

    const SWMediumTLaser: Any = function SWMediumTLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWMediumTLaser.prototype = Object.create(target.Weapon.prototype);
    SWMediumTLaser.prototype.constructor = SWMediumTLaser;

    const SWHeavyTLaser: Any = function SWHeavyTLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWHeavyTLaser.prototype = Object.create(target.Weapon.prototype);
    SWHeavyTLaser.prototype.constructor = SWHeavyTLaser;

    const SWHeavyTLaserBattery: Any = function SWHeavyTLaserBattery(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWHeavyTLaserBattery.prototype = Object.create(target.Weapon.prototype);
    SWHeavyTLaserBattery.prototype.constructor = SWHeavyTLaserBattery;

    const SWLightLaserE: Any = function SWLightLaserE(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWLightLaserE.prototype = Object.create(target.Weapon.prototype);
    SWLightLaserE.prototype.constructor = SWLightLaserE;

    const SWMediumLaserE: Any = function SWMediumLaserE(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWMediumLaserE.prototype = Object.create(target.Weapon.prototype);
    SWMediumLaserE.prototype.constructor = SWMediumLaserE;

    const SWHeavyLaserE: Any = function SWHeavyLaserE(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWHeavyLaserE.prototype = Object.create(target.Weapon.prototype);
    SWHeavyLaserE.prototype.constructor = SWHeavyLaserE;

    const SWLightTLaserE: Any = function SWLightTLaserE(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWLightTLaserE.prototype = Object.create(target.Weapon.prototype);
    SWLightTLaserE.prototype.constructor = SWLightTLaserE;

    const SWMediumTLaserE: Any = function SWMediumTLaserE(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWMediumTLaserE.prototype = Object.create(target.Weapon.prototype);
    SWMediumTLaserE.prototype.constructor = SWMediumTLaserE;

    const SWHeavyTLaserE: Any = function SWHeavyTLaserE(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWHeavyTLaserE.prototype = Object.create(target.Weapon.prototype);
    SWHeavyTLaserE.prototype.constructor = SWHeavyTLaserE;

    const SWMediumLaserAF: Any = function SWMediumLaserAF(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWMediumLaserAF.prototype = Object.create(target.Weapon.prototype);
    SWMediumLaserAF.prototype.constructor = SWMediumLaserAF;

    const SWLightIon: Any = function SWLightIon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWLightIon.prototype = Object.create(target.Weapon.prototype);
    SWLightIon.prototype.constructor = SWLightIon;

    const SWMediumIon: Any = function SWMediumIon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWMediumIon.prototype = Object.create(target.Weapon.prototype);
    SWMediumIon.prototype.constructor = SWMediumIon;

    const SWHeavyIon: Any = function SWHeavyIon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWHeavyIon.prototype = Object.create(target.Weapon.prototype);
    SWHeavyIon.prototype.constructor = SWHeavyIon;

    const SWCapitalConcussion: Any = function SWCapitalConcussion(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    SWCapitalConcussion.prototype = Object.create(target.Torpedo.prototype);
    SWCapitalConcussion.prototype.constructor = SWCapitalConcussion;

    const SWCapitalProton: Any = function SWCapitalProton(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    SWCapitalProton.prototype = Object.create(target.Torpedo.prototype);
    SWCapitalProton.prototype.constructor = SWCapitalProton;

    const SWTractorBeam: Any = function SWTractorBeam(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWTractorBeam.prototype = Object.create(target.Weapon.prototype);
    SWTractorBeam.prototype.constructor = SWTractorBeam;


    const SWAntifighterConcussion: Any = function SWAntifighterConcussion(this: Any, json: Any, ship: Ship) {
        window.Torpedo.call(this, json, ship);
    };
    SWAntifighterConcussion.prototype = Object.create(target.Torpedo.prototype);
    SWAntifighterConcussion.prototype.constructor = SWAntifighterConcussion;


    const SWFighterASLaserR: Any = function SWFighterASLaserR(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWFighterASLaserR.prototype = Object.create(target.Weapon.prototype);
    SWFighterASLaserR.prototype.constructor = SWFighterASLaserR;


    const SWFighterASLaser: Any = function SWFighterASLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    SWFighterASLaser.prototype = Object.create(target.Weapon.prototype);
    SWFighterASLaser.prototype.constructor = SWFighterASLaser;

    return { SWFighterLaser, SWFighterIon, SWFtrProtonTorpedo, SWFtrProtonTorpedoLauncher, SWFtrConcMissile, SWFtrConcMissileLauncher, SWLightLaser, SWMediumLaser, SWHeavyLaser, SWLightTLaser, SWMediumTLaser, SWHeavyTLaser, SWHeavyTLaserBattery, SWLightLaserE, SWMediumLaserE, SWHeavyLaserE, SWLightTLaserE, SWMediumTLaserE, SWHeavyTLaserE, SWMediumLaserAF, SWLightIon, SWMediumIon, SWHeavyIon, SWCapitalConcussion, SWCapitalProton, SWTractorBeam, SWAntifighterConcussion, SWFighterASLaserR, SWFighterASLaser };
}
