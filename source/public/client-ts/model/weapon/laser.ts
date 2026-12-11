import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import type { FireOrder } from '../../types/entries';
import { legacyPrototype } from '../../legacyCompat';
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

export function createLaserClasses(target: Window) {

    class Laser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Laser, ['constructor']);

    class HeavyLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];        
            }

        	return this;
        }
    }
    legacyPrototype(HeavyLaser, ['constructor', 'initializationUpdate']);

    class MediumLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MediumLaser, ['constructor']);

    class LightLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightLaser, ['constructor']);

    class BattleLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BattleLaser, ['constructor']);

    class AssaultLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AssaultLaser, ['constructor']);

    class HvyAssaultLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyAssaultLaser, ['constructor']);

    class AdvancedAssaultLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AdvancedAssaultLaser, ['constructor']);

    class NeutronLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];          
            }

        	return this;
        }
    }
    legacyPrototype(NeutronLaser, ['constructor', 'initializationUpdate']);

    class ImprovedNeutronLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];        
            }

        	return this;
        }
    }
    legacyPrototype(ImprovedNeutronLaser, ['constructor', 'initializationUpdate']);

    class PowerLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];         
            }

        	return this;
        }
    }
    legacyPrototype(PowerLaser, ['constructor', 'initializationUpdate']);

    class MedPowerLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];         
            }

        	return this;
        }
    }
    legacyPrototype(MedPowerLaser, ['constructor', 'initializationUpdate']);

    class LaserLance extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LaserLance, ['constructor']);

    class HeavyLaserLance extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyLaserLance, ['constructor']);

    class TacLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TacLaser, ['constructor']);

    class CustomStrikeLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomStrikeLaser, ['constructor']);

    class ImperialLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ImperialLaser, ['constructor']);

    class BlastLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BlastLaser, ['constructor']);

    class ImprovedBlastLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ImprovedBlastLaser, ['constructor']);

    class CombatLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CombatLaser, ['constructor']);

    class LaserCutter extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LaserCutter, ['constructor']);


    class LaserAccelerator extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LaserAccelerator, ['constructor']);

    class Maser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Maser, ['constructor']);

    class SpinalLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];         
            }

        	return this;
        }
    }
    legacyPrototype(SpinalLaser, ['constructor', 'initializationUpdate']);

    class LtBlastLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtBlastLaser, ['constructor']);

    class UltralightLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UltralightLaser, ['constructor']);

    class UnreliableBattleLaser extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UnreliableBattleLaser, ['constructor']);

    //GTS_Triad
    class PhotonicPrismBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            //Show shots remaining for Mode 1 (Split) only.
            if (this.firingMode == 1) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }
            return this;
        }

        /* Mode 1 (Split): Twin Array pattern - one click per shot, up to guns (3) shots.
         * Each click assigns one shot to the clicked target. The player can click the same
         * target multiple times or different targets for each shot.
         * Modes 2-5: single shot - handled by the engine's default path (canSplitShots=false).
         * Only Mode 1 reaches doMultipleFireOrders since canSplitShotsArray[1]=true only. */
        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {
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
            return fireOrdersArray as unknown as FireOrder[]; // TYPE-ODDITY: a client-built order literal, as GravityNet
        }

        override checkFinished() {
            //Mode 1: finished when all 3 shots are allocated.
            if (this.firingMode == 1 && this.fireOrders.length >= this.guns) return true;
            //Modes 2-5: always one shot, finished immediately after declaring.
            if (this.firingMode != 1 && this.fireOrders.length >= 1) return true;
            return false;
        }
    }
    legacyPrototype(PhotonicPrismBeam, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class LtPrismBeam extends Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtPrismBeam, ['constructor']);

    return { Laser, HeavyLaser, MediumLaser, LightLaser, BattleLaser, AssaultLaser, HvyAssaultLaser, AdvancedAssaultLaser, NeutronLaser, ImprovedNeutronLaser, PowerLaser, MedPowerLaser, LaserLance, HeavyLaserLance, TacLaser, CustomStrikeLaser, ImperialLaser, BlastLaser, ImprovedBlastLaser, CombatLaser, LaserCutter, LaserAccelerator, Maser, SpinalLaser, LtBlastLaser, UltralightLaser, UnreliableBattleLaser, PhotonicPrismBeam, LtPrismBeam };
}
