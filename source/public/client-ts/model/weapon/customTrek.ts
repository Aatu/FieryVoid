// Port of client/model/weapon/customTrek.js (Star Trek custom weapons and systems; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import type { Offset } from '../hexagon/Offset';
import { legacyPrototype } from '../../legacyCompat';
import type { ShipSystem, Weapon } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import { nullAsZero } from '../../serverNumbers';

export function createCustomTrekClasses(target: Window) {
    class TrekLtPhaseCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekLtPhaseCannon, ['constructor']);

    class TrekFtrPhaseCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekFtrPhaseCannon, ['constructor']);

    class TrekFtrPhaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekFtrPhaser, ['constructor']);

    class TrekPhaseCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhaseCannon, ['constructor']);

    class TrekHvyPhaseCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekHvyPhaseCannon, ['constructor']);


    class TrekPhasedPulseAccelerator extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhasedPulseAccelerator, ['constructor']);

    class TrekPhasedPulseCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhasedPulseCannon, ['constructor']);


    class TrekPhotonicTorp extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhotonicTorp, ['constructor']);

    class TrekSpatialTorp extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekSpatialTorp, ['constructor']);


    class TrekWarpDrive extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekWarpDrive, ['constructor']);

    class TrekImpulseDrive extends target.Engine {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekImpulseDrive, ['constructor']);

    class TrekShieldProjection extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.defensiveType = "none";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
            //this is made to be a shield just to display arc visually, no actual protection
            return 0;
        }
    }
    legacyPrototype(TrekShieldProjection, ['constructor', 'getDefensiveHitChangeMod']);

    class TrekShieldProjector extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.defensiveType = "none";
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
            //this is made to be a shield just to display arc visually, no actual protection
            return 0;
        }
    }
    legacyPrototype(TrekShieldProjector, ['constructor', 'hasMaxBoost', 'getMaxBoost', 'getDefensiveHitChangeMod']);

    class TrekShieldFtr extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekShieldFtr, ['constructor']);


    class TrekPhotonTorp extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhotonTorp, ['constructor']);

    class TrekPhaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhaser, ['constructor']);

    class TrekPhaserLance extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhaserLance, ['constructor']);

    class TrekLightPhaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekLightPhaser, ['constructor']);

    class TrekLightPhaserLance extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekLightPhaserLance, ['constructor']);

    class HvyPlasmaProjector extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyPlasmaProjector, ['constructor']);

    class LtPlasmaProjector extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtPlasmaProjector, ['constructor']);

    class TrekPlasmaBurst extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }

        override initBoostableInfo() {
            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '2-12';
                    this.data["Boostlevel"] = '0';
                    break;
                case 1:
                    this.data["Damage"] = '4 - 24';
                    this.data["Boostlevel"] = '1';
                    break;

                default:
                    this.data["Damage"] = '2-12';
                    this.data["Boostlevel"] = '0';
                    break;
            }
            return this;
        }
    }
    legacyPrototype(TrekPlasmaBurst, ['constructor', 'hasMaxBoost', 'getMaxBoost', 'initBoostableInfo']);


    class TrekFtrPhotonTorpedo extends target.FighterMissileRack {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekFtrPhotonTorpedo, ['constructor']);

    class TrekFtrPhotonTorpedoAmmo extends target.Ammo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.range = 10;
            this.distanceRange = 20;
            this.hitChanceMod = 0;
        }
    }
    legacyPrototype(TrekFtrPhotonTorpedoAmmo, ['constructor']);



    class TrekEarlyFighterDisabler extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekEarlyFighterDisabler, ['constructor']);

    class TrekFighterDisabler extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekFighterDisabler, ['constructor']);


    class TrekLightDisabler extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekLightDisabler, ['constructor']);

    class TrekMediumDisabler extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekMediumDisabler, ['constructor']);


    class CloakingDevice extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if (this.active) {
                this.outputDisplay = "CLOAK";
            } else {
                this.outputDisplay = '-';
            }
            let power = this.powerReq;

            if (window.gamedata.gamephase == -1) {
                let ship = this.ship;
                if (window.shipManager.power.isOfflineOnTurn(ship, this, window.gamedata.turn)) this.active = false;
            }

            if (power == 0) {
                this.data["Power Used"] = 'None';
            } else {
                this.data["Power Used"] = this.powerReq;
            }
            return this;
        }

        override canActivate() {
            let ship = this.ship;
            if (window.gamedata.gamephase == -1 && !this.active && !window.shipManager.power.isOfflineOnTurn(ship, this, window.gamedata.turn)) return true;

            return false;
        }

        override canDeactivate() {
            if (window.gamedata.gamephase == -1 && this.active) return true;

            return false;
        }

        override doActivate() {
            this.active = true;
        }

        override doDeactivate() {
            this.active = false;
        }

        override doIndividualNotesTransfer(): undefined { // falls off the end (base: boolean)

            if (window.gamedata.gamephase == -1) {
                let active = this.active; //Was shaded this turn.		
                this.individualNotesTransfer = Array();
                if (active) {
                    this.individualNotesTransfer.push(1);
                }
            }
        }

        override afterDraftRestore() {
            this.initializationUpdate();   //outputDisplay
        }

        /*What the server's checkStealthNextPhase (customTrek.php) will record when the
          Deployment/Pre-Turn phase advances, judged against the CURRENT cloak toggle: an
          uncloaked ship is marked detected by every enemy team, a cloaked one only by teams
          whose scanner rating reaches it with line of sight. Called only through
          shipManager.getStealthToggleForecast, which owns the phase/ownership gating.*/
        override forecastDetectionTrek(ship: Ship) {
            //A cloak that cannot work at all can't hide the ship, whatever the toggle says.
            if (window.shipManager.systems.isDestroyed(ship, this)) return true;
            if (window.shipManager.power.isOffline(ship, this)) return true;
            if (!this.active) return true; //Not cloaked: the server marks it detected by every enemy team.

            return window.shipManager.isDetectedByAnyEnemy(ship, CloakingDevice.prototype.getDetectionRating);
        }

        /*How far one enemy unit can see a cloaked ship. Mirrors CloakingDevice::isDetected
          (customTrek.php): scanner output (ELINT scanners included - ElintScanner extends
          Scanner server-side), x1.5 for bases and ELINT ships, unmodified for everyone else;
          a fighter flight uses half its offensive bonus. Disabled ships see nothing.*/
        getDetectionRating(otherShip: Ship) {
            if (otherShip.flight) return Math.ceil((otherShip.offensivebonus || 0) / 2);
            if (window.shipManager.isDisabled(otherShip)) return 0;

            let scanners = window.shipManager.systems.getScannerList(otherShip, true);

            let totalDetection = 0;
            for (let i = 0; i < scanners.length; i++) {
                if (window.shipManager.systems.isDestroyed(otherShip, scanners[i])) continue;
                if (window.shipManager.power.isOfflineOnTurn(otherShip, scanners[i], window.gamedata.turn)) continue;
                totalDetection += scanners[i].output;
            }

            if (otherShip.base || window.shipManager.hasSpecialAbility(otherShip, "ELINT")) {
                return Math.floor(totalDetection * 1.5);
            }

            return Math.floor(totalDetection);
        }

        override isDetectedTrek(ship: Ship) {
            if (window.gamedata.gamephase == -1 && window.gamedata.turn == 1) return true;  //Do not hide in Turn 1 Deployment Phase.  
            if (window.shipManager.isDestroyed(ship)) return true;//It's blown up, assume revealed.       
            if (this.detected === true) return true; // Fallback support for boolean legacy saves
        	let myTeam = window.gamedata.getPlayerTeam();    
            if (Array.isArray(this.detectedNew) && this.detectedNew.includes(myTeam as number)) return true; // Already detected by our team. (myTeam undefined for a spectator: never included)

        	if (myTeam === undefined) { // A third player viewing, only show detected ships if ALL teams can see them
                let enemyTeams = [];
                for (const slot of Object.values(window.gamedata.slots || {})) {
                    if (slot.team !== ship.team && enemyTeams.indexOf(slot.team) === -1) {
                        enemyTeams.push(slot.team);
                    }
                }

                let allOthersDetected = (enemyTeams.length > 0);
                for (let j = 0; j < enemyTeams.length; j++) {
                    let teamId = enemyTeams[j];
                    if (!Array.isArray(this.detectedNew) || this.detectedNew.indexOf(teamId as number) === -1) { // j < length
                        allOthersDetected = false;
                        break;
                    }
                }

                if (allOthersDetected) return true;
        	}	    

            if (window.shipManager.systems.isDestroyed(ship, this)) return true;
            if (window.shipManager.power.isOffline(ship, this)) return true;

            /* //Check server side at end of Movement
            if (gamedata.gamephase != 3 && gamedata.gamephase != 5) return false;  //Cannot only try to detect at start of Firing Phase (and Initial Phase should be handled on server via detected value).

            // Check all enemy ships to see if any can detect this ship
            for (const otherShip of gamedata.ships) {
                if (otherShip.team === ship.team) continue; // Skip friendly ships
                if (gamedata.isTerrain(otherShip.shipSizeClass, otherShip.userid)) continue; //Skip Terrain 
                if (shipManager.isDestroyed(otherShip)) continue; //Skip destroyed

                let totalDetection = 0;

                if (!otherShip.flight) {
                    if (shipManager.isDisabled(otherShip)) continue; //Skip disabled ships               
                    // Not a fighter — use scanner systems for detection
                    const scanners = shipManager.systems.getScannerList(otherShip, true);

                    for (const scanner of scanners) {
                        if (!shipManager.systems.isDestroyed(otherShip, scanner) && !shipManager.power.isOfflineOnTurn(otherShip, scanner, gamedata.turn)) {
                            totalDetection += scanner.output;
                        }
                    }

                    // Apply detection multiplier based on ship type
                    if (otherShip.base) {
                        totalDetection = Math.floor(totalDetection * 1.5);
                    } else if (shipManager.hasSpecialAbility(otherShip, "ELINT")) {
                        //Then add any Detect Stealth bonus here.
                        var bonusDSEW = ew.getEWByType("Detect Stealth", otherShip);
                        totalDetection += bonusDSEW;
                    } else {
                        totalDetection = Math.floor(totalDetection * 0.5);
                    }
                } else {
                    // Fighter unit — use offensive bonus
                    if (otherShip.offensivebonus) totalDetection = Math.ceil(otherShip.offensivebonus / 3);
                }

                // Get distance to the stealth ship and check line of sight
                const distance = parseFloat(mathlib.getDistanceBetweenShipsInHex(ship, otherShip));
                var loSBlocked = false;
                //var blockedLosHex = weaponManager.getBlockedHexes(); //Check if there are any hexes that block LoS
                var blockedLosHex = gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.        
                var shipPos = shipManager.getShipPosition(ship);
                var otherShipPos = shipManager.getShipPosition(otherShip);
                loSBlocked = mathlib.isLoSBlocked(shipPos, otherShipPos, blockedLosHex); // Defaults to false (LoS NOT blocked)            

                // If within detection range, the ship is revealed
                if (totalDetection >= distance && !loSBlocked) { //In range and LoS not blocked.
                    this.detected = true;
                    return true; //Just return, if one ship can see the stealthed ship then all can.
                }
            }
            */
            // No one detected the ship
            return false;
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): the Pre-Turn toggle.
    CloakingDevice.prototype.draftStateKeys = ['active'];
    CloakingDevice.prototype.draftStatePhases = [-1];
    legacyPrototype(CloakingDevice, ['constructor', 'initializationUpdate', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore', 'forecastDetectionTrek', 'getDetectionRating', 'isDetectedTrek']);


    class TrekEarlyDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekEarlyDisruptor, ['constructor']);

    class TrekLightDisruptorArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekLightDisruptorArray, ['constructor']);

    class TrekLightDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekLightDisruptor, ['constructor']);

    class TrekEarlyLightDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekEarlyLightDisruptor, ['constructor']);

    class TrekMedDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekMedDisruptor, ['constructor']);

    class TrekEarlyMedDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekEarlyMedDisruptor, ['constructor']);

    class TrekDisruptorCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekDisruptorCannon, ['constructor']);

    class TrekKlingonLauncher extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) {
            let distancePenalized = Math.max(0, distance - 10); //ignore first 10 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }
    }
    legacyPrototype(TrekKlingonLauncher, ['constructor', 'calculateSpecialRangePenalty']);

    class CombatTransporter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CombatTransporter, ['constructor']);

    class MicroJumpSystem extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            //this.defensiveType = "Blink";
        }

        /*
        MicroJumpSystem.prototype.getDefensiveHitChangeMod = function (target, shooter, weapon) {
            if (weapon.ballistic && this.fireOrders.length > 0 && gamedata.gamephase == 3) {
                var fireOrder = this.fireOrders[0];

                const notes = fireOrder.notes; // e.g. "shooter: 2,-2 target: 2,0 dis: 2"

                // Default distance
                let dis = 0;

                // Try to extract the number after "dis:"
                const match = notes.match(/dis:\s*(\d+)/);

                if (match) {
                    dis = parseInt(match[1], 10);
                }

                const mod = dis * 2;
                return mod;
            } else {
                return 0;
            }

        };
        */
        override isPosOnSpecialArc(shooter: Ship, target: Offset) { // an Offset: getCompassHeadingOfPoint reads it as a hex only through instanceof Offset
            let shooterPos = window.shipManager.getShipPosition(shooter);
            let targetCompassHeading = window.mathlib.getCompassHeadingOfPoint(shooterPos, target);
            let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);

            if (Object.values(window.gamedata.blockedHexes).some((h) => h.q === target.q && h.r === target.r)) {
                let html = "You cannot Warp Jump onto Terrain!";
                confirm.warning(html);
                return false;

            }

            const hexDirections = [0, 60, 120, 180, 240, 300];

            function isInArc(angle: number, start: number, end: number) {
                if (start <= end) {
                    return angle >= start && angle <= end;
                } else {
                    // arc wraps around 0
                    return angle >= start || angle <= end;
                }
            }

            //No roll flipping, as side direction are symmetrical :)    
            const validDirections = hexDirections.filter(dir =>
                isInArc(dir, nullAsZero(this.startArc), nullAsZero(this.endArc))
            );

            const tolerance = 0.5; // degrees

            for (let dir of validDirections) {
                let absoluteDir = window.mathlib.addToDirection(dir, shooterFacing);
                let delta = Math.abs(targetCompassHeading - absoluteDir);
                delta = delta > 180 ? 360 - delta : delta;

                if (delta <= tolerance) {
                    return true;
                }
            }

            return false;
        }
    }
    legacyPrototype(MicroJumpSystem, ['constructor', 'isPosOnSpecialArc']);

    class TrekPhotonTorpKelly extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TrekPhotonTorpKelly, ['constructor']);


    class TrekPhaserKelly extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }

        override initBoostableInfo() {
        	switch (window.shipManager.power.getBoost(this)) {
        		case 0:
        			this.data["Damage"] = '6 - 36';
        			this.data["Boostlevel"] = '0';
        			break;
        		case 1:
        			this.data["Damage"] = '7 - 42';
        			this.data["Boostlevel"] = '1';
        			break;
        		case 2:
        			this.data["Damage"] = '8 - 48';
        			this.data["Boostlevel"] = '2';
        			break;
        		case 3:
        			this.data["Damage"] = '9 - 54';
        			this.data["Boostlevel"] = '3';
        			break;
        		case 4:
        			this.data["Damage"] = '10 - 60';
        			this.data["Boostlevel"] = '4';
        			break;
        		case 5:
        			this.data["Damage"] = '11 - 66';
        			this.data["Boostlevel"] = '5';
        			break;
        		case 6:
        			this.data["Damage"] = '12 - 72';
        			this.data["Boostlevel"] = '6';
        			break;            
        		default:
        			this.data["Damage"] = '6 - 36';
        			this.data["Boostlevel"] = '0';
        			break;
        	}
        	return this;
        }
    }
    legacyPrototype(TrekPhaserKelly, ['constructor', 'hasMaxBoost', 'getMaxBoost', 'initBoostableInfo']);




    class TrekPhaserKellyType7 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            //Part-way through a Sustained sequence (S1) the phaser is committed to Sustained mode - a Normal
            //shot would throw away the second Sustained shot. Rebuilt from the server's overloadshots on every
            //gamedata update, so it lifts itself once the sequence ends.
            if (this.isSustainLocked()) this.hideFiringModeSelector = true;
        }

        isSustainLocked() {
            return this.overloadshots > 0 && this.overloadshots < this.extraoverloadshotsArray[1];
        }

        override initializationUpdate() {
            let ship = this.ship;
            if (window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0) {
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
                this.data["Current Target"] = target.name;
            } else {
                delete this.data["Current Target"];
            }

            return this;
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }

        override initBoostableInfo() {
        	switch (window.shipManager.power.getBoost(this)) {
        		case 0:
        			this.data["Damage"] = '7 - 42';
        			this.data["Boostlevel"] = '0';
        			break;
        		case 1:
        			this.data["Damage"] = '8 - 48';
        			this.data["Boostlevel"] = '2';
        			break;
        		case 2:
        			this.data["Damage"] = '9 - 54';
        			this.data["Boostlevel"] = '3';
        			break;
        		case 3:
        			this.data["Damage"] = '10 - 60';
        			this.data["Boostlevel"] = '4';
        			break;
        		case 4:
        			this.data["Damage"] = '11 - 66';
        			this.data["Boostlevel"] = '5';
        			break;
        		case 5:
        			this.data["Damage"] = '12 - 72';
        			this.data["Boostlevel"] = '6';
        			break;  
        		case 6:
        			this.data["Damage"] = '13 - 78';
        			this.data["Boostlevel"] = '7';
        			break;     
        		case 7:
        			this.data["Damage"] = '14 - 84';
        			this.data["Boostlevel"] = '8';
        			break;                                 
        		default:
        			this.data["Damage"] = '7 - 42';
        			this.data["Boostlevel"] = '0';
        			break;
        	}
        	return this;
        }
    }
    legacyPrototype(TrekPhaserKellyType7, ['constructor', 'isSustainLocked', 'initializationUpdate', 'hasMaxBoost', 'getMaxBoost', 'initBoostableInfo']);

    class TrekPhaserKellyType4 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	switch (this.turnsloaded) {
        		case 0:
        			this.data["Damage"] = '4 - 24';
        			break;
        		case 1:
        			this.data["Damage"] = '2 - 12';
        			break;
        		case 2:
        			this.data["Damage"] = '4 - 24';
        			break;          
        		default:
        			this.data["Damage"] = '4 - 24';
        			break;
        	}
        	return this;
        }
    }
    legacyPrototype(TrekPhaserKellyType4, ['constructor', 'initializationUpdate']);

    class TrekShieldProjectionKelly extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.defensiveType = "none";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
            //this is made to be a shield just to display arc visually, no actual protection
            return 0;
        }
    }
    legacyPrototype(TrekShieldProjectionKelly, ['constructor', 'getDefensiveHitChangeMod']);

    class TrekPhotonTorpMultiKelly extends target.Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	if(this.fireOrders.length == 0){
        		this.data["Number of shots"] = this.turnsloaded;
        		this.maxVariableShots = this.turnsloaded; 
        	}else{
        		this.data["Number of shots"] = this.maxVariableShots;
        	}
        	return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {

        	//Don't add Firing Order and give player error message if they are out of ammo.
        	if(this.data["Number of shots"] <= 0){
        		confirm.error("A Photon Launcher does not have enough ammo to target another shot.");		
        		return; //No more shots to allocated!
        	}

        	for (let s = 0; s < this.guns; s++) {
        		let number = this.fireOrders.length + 1;
        		//a shot withdrawn from the middle leaves the last number taken: the board finds a shot's marker and line by id
        		while (this.fireOrders.some(order => String(order.id) === shooter.id + "_" + this.id + "_" + number)) number++;
        		let fireid = shooter.id + "_" + this.id + "_" + number;

        		let calledid = -1; //Ballistic Topredo CANNOT make called shots.

        	    let damageClass = this.data["Weapon type"].toLowerCase();
        	    let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;

        	    let fire = {
        	        id: fireid,
        	        type: 'ballistic',
        	        shooterid: shooter.id,
        	        targetid: target.id,
        	        weaponid: this.id,
        	        calledid: calledid,
        	        turn: window.gamedata.turn,
        	        firingMode: this.firingMode,
        	        shots: this.defaultShots,
        	        x: "null",
        	        y: "null",
        	        damageclass: damageClass,
        	        chance: chance,
        			hitmod: 0,	        
        	        notes: "Split"	        
        	        };

        		this.maxVariableShots = nullAsZero(this.maxVariableShots) - fire.shots; 

            	return fire as unknown as FireOrder; // TYPE-ODDITY: a client-built order literal (one, not an array; weaponManager wraps it)
        	}
        }

        override checkFinished() {
        	if(this.fireOrders.length == this.turnsloaded) return true; 
            return false;
        }

        /* A magazine: each shot held is an order of its own, at a target of its own. How many it holds this turn, those
           already declared included - the weapon strip shows one icon per shot (UI/shipTooltipWeapons.ts). */
        override shotsHeld() {
        	return Number(this.turnsloaded) || 0;
        }
    }
    legacyPrototype(TrekPhotonTorpMultiKelly, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished', 'shotsHeld']);

    class MicroJumpSystemKelly extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override isPosOnSpecialArc(shooter: Ship, target: Offset) { // an Offset: getCompassHeadingOfPoint reads it as a hex only through instanceof Offset
            let shooterPos = window.shipManager.getShipPosition(shooter);
            let targetCompassHeading = window.mathlib.getCompassHeadingOfPoint(shooterPos, target);
            let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);

            if (Object.values(window.gamedata.blockedHexes).some((h) => h.q === target.q && h.r === target.r)) {
                let html = "You cannot Warp Jump onto Terrain!";
                confirm.warning(html);
                return false;

            }

            const hexDirections = [0, 60, 120, 180, 240, 300];

            function isInArc(angle: number, start: number, end: number) {
                if (start <= end) {
                    return angle >= start && angle <= end;
                } else {
                    // arc wraps around 0
                    return angle >= start || angle <= end;
                }
            }

            //No roll flipping, as side direction are symmetrical :)    
            const validDirections = hexDirections.filter(dir =>
                isInArc(dir, nullAsZero(this.startArc), nullAsZero(this.endArc))
            );

            const tolerance = 0.5; // degrees

            for (let dir of validDirections) {
                let absoluteDir = window.mathlib.addToDirection(dir, shooterFacing);
                let delta = Math.abs(targetCompassHeading - absoluteDir);
                delta = delta > 180 ? 360 - delta : delta;

                if (delta <= tolerance) {
                    return true;
                }
            }

            return false;
        }
    }
    legacyPrototype(MicroJumpSystemKelly, ['constructor', 'isPosOnSpecialArc']);

    return { TrekLtPhaseCannon, TrekFtrPhaseCannon, TrekFtrPhaser, TrekPhaseCannon, TrekHvyPhaseCannon, TrekPhasedPulseAccelerator, TrekPhasedPulseCannon, TrekPhotonicTorp, TrekSpatialTorp, TrekWarpDrive, TrekImpulseDrive, TrekShieldProjection, TrekShieldProjector, TrekShieldFtr, TrekPhotonTorp, TrekPhaser, TrekPhaserLance, TrekLightPhaser, TrekLightPhaserLance, HvyPlasmaProjector, LtPlasmaProjector, TrekPlasmaBurst, TrekFtrPhotonTorpedo, TrekFtrPhotonTorpedoAmmo, TrekEarlyFighterDisabler, TrekFighterDisabler, TrekLightDisabler, TrekMediumDisabler, CloakingDevice, TrekEarlyDisruptor, TrekLightDisruptorArray, TrekLightDisruptor, TrekEarlyLightDisruptor, TrekMedDisruptor, TrekEarlyMedDisruptor, TrekDisruptorCannon, TrekKlingonLauncher, CombatTransporter, MicroJumpSystem, TrekPhotonTorpKelly, TrekPhaserKelly, TrekPhaserKellyType7, TrekPhaserKellyType4, TrekShieldProjectionKelly, TrekPhotonTorpMultiKelly, MicroJumpSystemKelly };
}
