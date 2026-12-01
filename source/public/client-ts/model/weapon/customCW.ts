import type { Ship } from '../ship';
// Port of client/model/weapon/customCW.js (custom CW weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomCWClasses(target: Window): Record<string, Any> {
    const CWHeavyTurbolaser: Any = function CWHeavyTurbolaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWHeavyTurbolaser.prototype = Object.create(target.Weapon.prototype);
    CWHeavyTurbolaser.prototype.constructor = CWHeavyTurbolaser;

    const CWTwinHeavyTurbolaser: Any = function CWTwinHeavyTurbolaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWTwinHeavyTurbolaser.prototype = Object.create(target.Weapon.prototype);
    CWTwinHeavyTurbolaser.prototype.constructor = CWTwinHeavyTurbolaser;

    const CWQuadHeavyTurbolaser: Any = function CWQuadHeavyTurbolaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWQuadHeavyTurbolaser.prototype = Object.create(target.Weapon.prototype);
    CWQuadHeavyTurbolaser.prototype.constructor = CWQuadHeavyTurbolaser;

    const CWTurbolaser: Any = function CWTurbolaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWTurbolaser.prototype = Object.create(target.Weapon.prototype);
    CWTurbolaser.prototype.constructor = CWTurbolaser;

    const CWTwinTurbolaser: Any = function CWTwinTurbolaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWTwinTurbolaser.prototype = Object.create(target.Weapon.prototype);
    CWTwinTurbolaser.prototype.constructor = CWTwinTurbolaser;

    const CWQuadTurbolaser: Any = function CWQuadTurbolaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWQuadTurbolaser.prototype = Object.create(target.Weapon.prototype);
    CWQuadTurbolaser.prototype.constructor = CWQuadTurbolaser;

    const CWLaserCannon: Any = function CWLaserCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWLaserCannon.prototype = Object.create(target.Weapon.prototype);
    CWLaserCannon.prototype.constructor = CWLaserCannon;

    const CWTwinLaserCannon: Any = function CWTwinLaserCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWTwinLaserCannon.prototype = Object.create(target.Weapon.prototype);
    CWTwinLaserCannon.prototype.constructor = CWTwinLaserCannon;

    const CWQuadLaserCannon: Any = function CWQuadLaserCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWQuadLaserCannon.prototype = Object.create(target.Weapon.prototype);
    CWQuadLaserCannon.prototype.constructor = CWQuadLaserCannon;

    const CWPointDefenseLaser: Any = function CWPointDefenseLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWPointDefenseLaser.prototype = Object.create(target.Weapon.prototype);
    CWPointDefenseLaser.prototype.constructor = CWPointDefenseLaser;

    const CWConcussionMissile: Any = function CWConcussionMissile(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWConcussionMissile.prototype = Object.create(target.Weapon.prototype);
    CWConcussionMissile.prototype.constructor = CWConcussionMissile;

    const CWProtonTorpedo: Any = function CWProtonTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWProtonTorpedo.prototype = Object.create(target.Weapon.prototype);
    CWProtonTorpedo.prototype.constructor = CWProtonTorpedo;

    const CWIonCannon: Any = function CWIonCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWIonCannon.prototype = Object.create(target.Weapon.prototype);
    CWIonCannon.prototype.constructor = CWIonCannon;

    const CWHeavyIonCannon: Any = function CWHeavyIonCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWHeavyIonCannon.prototype = Object.create(target.Weapon.prototype);
    CWHeavyIonCannon.prototype.constructor = CWHeavyIonCannon;

    const CWLaserCannonsFtr: Any = function CWLaserCannonsFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWLaserCannonsFtr.prototype = Object.create(target.Weapon.prototype);
    CWLaserCannonsFtr.prototype.constructor = CWLaserCannonsFtr;

    /*var CWFtrConcussion = function CWFtrConcussion(json, ship) {
        Weapon.call(this, json, ship);
    };
    CWFtrConcussion.prototype = Object.create(Weapon.prototype);
    CWFtrConcussion.prototype.constructor = CWFtrConcussion; */

    const CWFighterTorpedoLauncher: Any = function  CWFighterTorpedoLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWFighterTorpedoLauncher.prototype = Object.create(target.Weapon.prototype);
    CWFighterTorpedoLauncher.prototype.constructor =  CWFighterTorpedoLauncher;

    const CWConcussionFtr: Any = function  CWConcussionFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWConcussionFtr.prototype = Object.create(target.Weapon.prototype);
    CWConcussionFtr.prototype.constructor =  CWConcussionFtr;

    const CWFighterProtonLauncher: Any = function  CWFighterProtonLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWFighterProtonLauncher.prototype = Object.create(target.Weapon.prototype);
    CWFighterProtonLauncher.prototype.constructor =  CWFighterProtonLauncher;

    const CWProtonFtr: Any = function  CWProtonFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CWProtonFtr.prototype = Object.create(target.Weapon.prototype);
    CWProtonFtr.prototype.constructor =  CWProtonFtr;

    return { CWHeavyTurbolaser, CWTwinHeavyTurbolaser, CWQuadHeavyTurbolaser, CWTurbolaser, CWTwinTurbolaser, CWQuadTurbolaser, CWLaserCannon, CWTwinLaserCannon, CWQuadLaserCannon, CWPointDefenseLaser, CWConcussionMissile, CWProtonTorpedo, CWIonCannon, CWHeavyIonCannon, CWLaserCannonsFtr, CWFighterTorpedoLauncher, CWConcussionFtr, CWFighterProtonLauncher, CWProtonFtr };
}
