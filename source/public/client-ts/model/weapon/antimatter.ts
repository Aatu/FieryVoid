import type { Ship } from '../ship';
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

    const AntimatterWeapon: Any = function AntimatterWeapon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AntimatterWeapon.prototype = Object.create(target.Weapon.prototype);
    AntimatterWeapon.prototype.constructor = AntimatterWeapon;
    AntimatterWeapon.prototype.calculateSpecialRangePenalty = function (distance: Any) {
    	let rangePenalty = 0;
    	let distanceEffective = distance + 3*window.shipManager.criticals.hasCritical(this, 'ReducedRangeAntimatter');//account for range reduced critical(s)
        rangePenalty += this.rangePenalty * Math.max(0,distanceEffective - this.rngNoPenalty);
        rangePenalty += this.rangePenalty * Math.max(0,distanceEffective - this.rngNormalPenalty);
        return rangePenalty;
    };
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


    const AntimatterConverter: Any = function AntimatterConverter(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntimatterConverter.prototype = Object.create(AntimatterWeapon.prototype);
    AntimatterConverter.prototype.constructor = AntimatterConverter;



    const AntiprotonGun: Any = function AntiprotonGun(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntiprotonGun.prototype = Object.create(AntimatterWeapon.prototype);
    AntiprotonGun.prototype.constructor = AntiprotonGun;

    const AntimatterCannon: Any = function AntimatterCannon(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntimatterCannon.prototype = Object.create(AntimatterWeapon.prototype);
    AntimatterCannon.prototype.constructor = AntimatterCannon;


    const AntiprotonDefender: Any = function AntiprotonDefender(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntiprotonDefender.prototype = Object.create(AntimatterWeapon.prototype);
    AntiprotonDefender.prototype.constructor = AntiprotonDefender;


    const AntimatterTorpedo: Any = function AntimatterTorpedo(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntimatterTorpedo.prototype = Object.create(AntimatterWeapon.prototype);
    AntimatterTorpedo.prototype.constructor = AntimatterTorpedo;


    const LightAntiprotonGun: Any = function LightAntiprotonGun(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    LightAntiprotonGun.prototype = Object.create(AntimatterWeapon.prototype);
    LightAntiprotonGun.prototype.constructor = LightAntiprotonGun;


    const LtAntimatterCannon: Any = function LtAntimatterCannon(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    LtAntimatterCannon.prototype = Object.create(AntimatterWeapon.prototype);
    LtAntimatterCannon.prototype.constructor = LtAntimatterCannon;

    const LtAntimatterCannonUnreliable: Any = function LtAntimatterCannonUnreliable(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    LtAntimatterCannonUnreliable.prototype = Object.create(AntimatterWeapon.prototype);
    LtAntimatterCannonUnreliable.prototype.constructor = LtAntimatterCannonUnreliable;

    const AntimatterShredder: Any = function AntimatterShredder(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntimatterShredder.prototype = Object.create(AntimatterWeapon.prototype);
    AntimatterShredder.prototype.constructor = AntimatterShredder;
    /* Replay: play this weapon's whole volley as one event rather than one victim at a time -
     * see animateWeaponVolleys in ReplayAnimationStrategy. In Shredder mode the server turns a
     * single trigger pull into one fire order per attack per unit within a hex of the aim point
     * (AntimatterShredder::beforeFiringOrderResolution), which the default per-target pass would
     * replay as a separate camera pan per victim. Purely presentational, so it lives on the
     * client prototype - nothing is added to the serialised payload. */
    AntimatterShredder.prototype.volleyAnimation = true;

    const AntimatterWave: Any = function AntimatterWave(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntimatterWave.prototype = Object.create(AntimatterWeapon.prototype);
    AntimatterWave.prototype.constructor = AntimatterWave;

    const AntimatterSlicer: Any = function AntimatterSlicer(this: Any, json: Any, ship: Ship) {
        AntimatterWeapon.call(this, json, ship);
    };
    AntimatterSlicer.prototype = Object.create(AntimatterWeapon.prototype);
    AntimatterSlicer.prototype.constructor = AntimatterSlicer;

    return { AntimatterWeapon, AntimatterConverter, AntiprotonGun, AntimatterCannon, AntiprotonDefender, AntimatterTorpedo, LightAntiprotonGun, LtAntimatterCannon, LtAntimatterCannonUnreliable, AntimatterShredder, AntimatterWave, AntimatterSlicer };
}
