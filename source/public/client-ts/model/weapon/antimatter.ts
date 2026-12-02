import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
// Port of client/model/weapon/antimatter.js (antimatter weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createAntimatterClasses(target: Window): Record<string, Any> {


    /* no longer needed, as of AntimatterConverter conversion to AntimatterWeapon
    var Antimatter = function Antimatter(json, ship) {
        Weapon.call(this, json, ship);
    };
    Antimatter.prototype = Object.create(Weapon.prototype);
    Antimatter.prototype.constructor = Antimatter;
    */

    class AntimatterWeapon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(this: Any, distance: Any) {
        	let rangePenalty = 0;
        	let distanceEffective = distance + 3*window.shipManager.criticals.hasCritical(this, 'ReducedRangeAntimatter');//account for range reduced critical(s)
            rangePenalty += this.rangePenalty * Math.max(0,distanceEffective - this.rngNoPenalty);
            rangePenalty += this.rangePenalty * Math.max(0,distanceEffective - this.rngNormalPenalty);
            return rangePenalty;
        }
    }
    legacyPrototype(AntimatterWeapon, ['constructor', 'calculateSpecialRangePenalty']);
    /* I don't know how to make this work - calling parent eludes me ATM; moving entire code to shipSystem.js!
    AntimatterWeapon.prototype.changeFiringMode = function () { //additional arrays to change during mode change - Antimatter-specific
    Weapon.prototype.changeFiringMode(this);
    	var updateDataPenalty = false; 
    	if (!mathlib.arrayIsEmpty(this.rngNoPenaltyArray)) {
    		this.rngNoPenalty = this.rngNoPenaltyArray[this.firingMode];
    		updateDataPenalty = true;
    	}
    	if (!mathlib.arrayIsEmpty(this.rngNormalPenaltyArray)) {
    		this.rngNormalPenaltyPenalty = this.rngNormalPenaltyArray[this.firingMode];
    		updateDataPenalty = true;
    	}
    	if (updateDataPenalty == true){
    		this.data["Range brackets"] = 'no penalty up to ' + this.rngNoPenalty + ' / regular up to ' + this.rngNormalPenalty + ' / double' ;
    	}

    	updateDataPenalty = false;
    	if (!mathlib.arrayIsEmpty(this.maxXArray)) {
    		this.maxX = this.maxXArray[this.firingMode];
    		updateDataPenalty = true;
    	}
    	if (!mathlib.arrayIsEmpty(this.dmgEquationArray)) {
    		this.dmgEquation = this.dmgEquationArray[this.firingMode];
    		updateDataPenalty = true;
    	}
    	if (updateDataPenalty == true){
    		this.data["X-dependent damage"] = this.dmgEquation + ' ( max X = ' + this.maxX + ')';
    	}
    }
    */


    class AntimatterConverter extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntimatterConverter, ['constructor']);



    class AntiprotonGun extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntiprotonGun, ['constructor']);

    class AntimatterCannon extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntimatterCannon, ['constructor']);


    class AntiprotonDefender extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntiprotonDefender, ['constructor']);


    class AntimatterTorpedo extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntimatterTorpedo, ['constructor']);


    class LightAntiprotonGun extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightAntiprotonGun, ['constructor']);


    class LtAntimatterCannon extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtAntimatterCannon, ['constructor']);

    class LtAntimatterCannonUnreliable extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtAntimatterCannonUnreliable, ['constructor']);

    class AntimatterShredder extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    /* Replay: play this weapon's whole volley as one event rather than one victim at a time -
     * see animateWeaponVolleys in ReplayAnimationStrategy. In Shredder mode the server turns a
     * single trigger pull into one fire order per attack per unit within a hex of the aim point
     * (AntimatterShredder::beforeFiringOrderResolution), which the default per-target pass would
     * replay as a separate camera pan per victim. Purely presentational, so it lives on the
     * client prototype - nothing is added to the serialised payload. */
    (AntimatterShredder.prototype as Any).volleyAnimation = true;
    legacyPrototype(AntimatterShredder, ['constructor', 'volleyAnimation']);

    class AntimatterWave extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntimatterWave, ['constructor']);

    class AntimatterSlicer extends AntimatterWeapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AntimatterSlicer, ['constructor']);

    return { AntimatterWeapon, AntimatterConverter, AntiprotonGun, AntimatterCannon, AntiprotonDefender, AntimatterTorpedo, LightAntiprotonGun, LtAntimatterCannon, LtAntimatterCannonUnreliable, AntimatterShredder, AntimatterWave, AntimatterSlicer };
}
