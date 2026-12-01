import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
// Port of client/model/weapon/laser.js (laser weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createLaserClasses(target: Window): Record<string, Any> {

    const Laser: Any = function Laser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Laser.prototype = Object.create(target.Weapon.prototype);
    Laser.prototype.constructor = Laser;

    const HeavyLaser: Any = function HeavyLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    HeavyLaser.prototype = Object.create(Laser.prototype);
    HeavyLaser.prototype.constructor = HeavyLaser;

    HeavyLaser.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];        
        }

    	return this;
    };

    const MediumLaser: Any = function MediumLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    MediumLaser.prototype = Object.create(Laser.prototype);
    MediumLaser.prototype.constructor = MediumLaser;

    const LightLaser: Any = function LightLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    LightLaser.prototype = Object.create(Laser.prototype);
    LightLaser.prototype.constructor = LightLaser;

    const BattleLaser: Any = function BattleLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    BattleLaser.prototype = Object.create(Laser.prototype);
    BattleLaser.prototype.constructor = BattleLaser;

    const AssaultLaser: Any = function AssaultLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    AssaultLaser.prototype = Object.create(Laser.prototype);
    AssaultLaser.prototype.constructor = AssaultLaser;

    const HvyAssaultLaser: Any = function HvyAssaultLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    HvyAssaultLaser.prototype = Object.create(Laser.prototype);
    HvyAssaultLaser.prototype.constructor = HvyAssaultLaser;

    const AdvancedAssaultLaser: Any = function AdvancedAssaultLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    AdvancedAssaultLaser.prototype = Object.create(Laser.prototype);
    AdvancedAssaultLaser.prototype.constructor = AdvancedAssaultLaser;

    const NeutronLaser: Any = function NeutronLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    NeutronLaser.prototype = Object.create(Laser.prototype);
    NeutronLaser.prototype.constructor = NeutronLaser;

    NeutronLaser.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];          
        }

    	return this;
    };

    const ImprovedNeutronLaser: Any = function ImprovedNeutronLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    ImprovedNeutronLaser.prototype = Object.create(Laser.prototype);
    ImprovedNeutronLaser.prototype.constructor = ImprovedNeutronLaser;

    ImprovedNeutronLaser.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];        
        }

    	return this;
    };

    const PowerLaser: Any = function PowerLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    PowerLaser.prototype = Object.create(Laser.prototype);
    PowerLaser.prototype.constructor = PowerLaser;

    PowerLaser.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];         
        }

    	return this;
    };

    const MedPowerLaser: Any = function MedPowerLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    MedPowerLaser.prototype = Object.create(Laser.prototype);
    MedPowerLaser.prototype.constructor = MedPowerLaser;

    MedPowerLaser.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];         
        }

    	return this;
    };

    const LaserLance: Any = function LaserLance(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    LaserLance.prototype = Object.create(Laser.prototype);
    LaserLance.prototype.constructor = LaserLance;

    const HeavyLaserLance: Any = function HeavyLaserLance(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    HeavyLaserLance.prototype = Object.create(Laser.prototype);
    HeavyLaserLance.prototype.constructor = HeavyLaserLance;

    const TacLaser: Any = function TacLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    TacLaser.prototype = Object.create(Laser.prototype);
    TacLaser.prototype.constructor = TacLaser;

    const CustomStrikeLaser: Any = function CustomStrikeLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    CustomStrikeLaser.prototype = Object.create(Laser.prototype);
    CustomStrikeLaser.prototype.constructor = CustomStrikeLaser;

    const ImperialLaser: Any = function ImperialLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    ImperialLaser.prototype = Object.create(Laser.prototype);
    ImperialLaser.prototype.constructor = ImperialLaser;

    const BlastLaser: Any = function BlastLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BlastLaser.prototype = Object.create(target.Weapon.prototype);
    BlastLaser.prototype.constructor = BlastLaser;

    const ImprovedBlastLaser: Any = function ImprovedBlastLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    ImprovedBlastLaser.prototype = Object.create(target.Weapon.prototype);
    ImprovedBlastLaser.prototype.constructor = ImprovedBlastLaser;

    const CombatLaser: Any = function CombatLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    CombatLaser.prototype = Object.create(Laser.prototype);
    CombatLaser.prototype.constructor = CombatLaser;

    const LaserCutter: Any = function LaserCutter(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    LaserCutter.prototype = Object.create(Laser.prototype);
    LaserCutter.prototype.constructor = LaserCutter;


    const LaserAccelerator: Any = function LaserAccelerator(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    LaserAccelerator.prototype = Object.create(Laser.prototype);
    LaserAccelerator.prototype.constructor = LaserAccelerator;

    const Maser: Any = function Maser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    Maser.prototype = Object.create(Laser.prototype);
    Maser.prototype.constructor = Maser;

    const SpinalLaser: Any = function SpinalLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    SpinalLaser.prototype = Object.create(Laser.prototype);
    SpinalLaser.prototype.constructor = SpinalLaser;

    SpinalLaser.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];         
        }

    	return this;
    };

    const LtBlastLaser: Any = function LtBlastLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    LtBlastLaser.prototype = Object.create(Laser.prototype);
    LtBlastLaser.prototype.constructor = LtBlastLaser;

    const UltralightLaser: Any = function UltralightLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    UltralightLaser.prototype = Object.create(Laser.prototype);
    UltralightLaser.prototype.constructor = UltralightLaser;

    const UnreliableBattleLaser: Any = function UnreliableBattleLaser(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    UnreliableBattleLaser.prototype = Object.create(Laser.prototype);
    UnreliableBattleLaser.prototype.constructor = UnreliableBattleLaser;

    //GTS_Triad
    const PhotonicPrismBeam: Any = function PhotonicPrismBeam(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    PhotonicPrismBeam.prototype = Object.create(target.Weapon.prototype);
    PhotonicPrismBeam.prototype.constructor = PhotonicPrismBeam;

    PhotonicPrismBeam.prototype.initializationUpdate = function () {
        //Show shots remaining for Mode 1 (Split) only.
        if (this.firingMode == 1) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }
        return this;
    };

    /* Mode 1 (Split): Twin Array pattern - one click per shot, up to guns (3) shots.
     * Each click assigns one shot to the clicked target. The player can click the same
     * target multiple times or different targets for each shot.
     * Modes 2-5: single shot - handled by the engine's default path (canSplitShots=false).
     * Only Mode 1 reaches doMultipleFireOrders since canSplitShotsArray[1]=true only. */
    PhotonicPrismBeam.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {
        let shotsOnTarget = 1; //one shot per click

        //Cap at guns (3 for Mode 1, reduced by GunLost crits if ever applicable).
        if (this.fireOrders.length >= this.guns) return;

        let fireOrdersArray = [];
        for (let s = 0; s < shotsOnTarget; s++) {
            let calledid = -1;
            let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
            if (chance < 1) continue;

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
                damageclass: 'Raking',
                chance: chance,
                hitmod: 0
            };
            fireOrdersArray.push(fire);
        }
        return fireOrdersArray;
    };

    PhotonicPrismBeam.prototype.checkFinished = function () {
        //Mode 1: finished when all 3 shots are allocated.
        if (this.firingMode == 1 && this.fireOrders.length >= this.guns) return true;
        //Modes 2-5: always one shot, finished immediately after declaring.
        if (this.firingMode != 1 && this.fireOrders.length >= 1) return true;
        return false;
    };

    const LtPrismBeam: Any = function LtPrismBeam(this: Any, json: Any, ship: Ship) {
        Laser.call(this, json, ship);
    };
    LtPrismBeam.prototype = Object.create(Laser.prototype);
    LtPrismBeam.prototype.constructor = LtPrismBeam;

    return { Laser, HeavyLaser, MediumLaser, LightLaser, BattleLaser, AssaultLaser, HvyAssaultLaser, AdvancedAssaultLaser, NeutronLaser, ImprovedNeutronLaser, PowerLaser, MedPowerLaser, LaserLance, HeavyLaserLance, TacLaser, CustomStrikeLaser, ImperialLaser, BlastLaser, ImprovedBlastLaser, CombatLaser, LaserCutter, LaserAccelerator, Maser, SpinalLaser, LtBlastLaser, UltralightLaser, UnreliableBattleLaser, PhotonicPrismBeam, LtPrismBeam };
}
